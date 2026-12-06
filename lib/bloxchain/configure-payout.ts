/**
 * Grants AGENT_REQUESTER on a minted BasicAccount.
 * The owner signs. The broadcaster submits. The agent only receives the requester role.
 */
import {
  createPublicClient,
  createWalletClient,
  getAddress,
  http,
  isAddress,
  keccak256,
  toBytes,
  type Address,
  type Hex,
  type PublicClient,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";

export const AGENT_REQUESTER_ROLE_NAME = "AGENT_REQUESTER";

/** Inner call gas. The role batch measures about 3.3M; less comes back as an empty revert. */
const INNER_GAS = BigInt(4_500_000);

/**
 * Outer transaction gas. Estimation stops when the outer call succeeds, and the
 * account records an out-of-gas inner call as success. This cap leaves room for the batch.
 */
const OUTER_GAS = BigInt(14_000_000);

export interface ConfigurePayoutAgentInput {
  ownerPrivateKey: Hex;
  agentPrivateKey: Hex;
  broadcasterPrivateKey: Hex;
  accountAddress: Address;
  rpcUrl: string;
  /** When set, this token is allowlisted for ERC-20 transfer. */
  payoutToken?: Address;
}

export interface ConfigurePayoutAgentResult {
  accountAddress: Address;
  agent: Address;
  broadcaster: Address;
  roleHash: Hex;
  roleTxHash: Hex | null;
  whitelistTxHash: Hex | null;
  gasTxHash: Hex | null;
}

interface RolePermission {
  functionSelector: Hex;
  grantedActionsBitmap: number | bigint;
}

interface FunctionSchemaReader {
  getFunctionSchema: (selector: Hex) => Promise<{
    enforceHandlerRelations: boolean;
    handlerForSelectors: readonly Hex[];
  }>;
}

interface RoleReader {
  getRole: (roleHash: Hex) => Promise<unknown>;
  getAuthorizedWallets: (roleHash: Hex) => Promise<Address[]>;
  getActiveRolePermissions: (roleHash: Hex) => Promise<RolePermission[]>;
}

interface EncodedAction {
  actionType: number;
  data: Hex;
}

interface MetaSigner {
  createUnsignedMetaTransactionForNew: (tx: unknown, params: unknown) => Promise<unknown>;
  signMetaTransaction: (unsigned: unknown, signer: Address, key: Hex) => Promise<unknown>;
}

/**
 * Role hash for the payout agent. Matches EngineBlox string keccak256.
 * Inputs: none. Output: bytes32. Errors: none.
 */
export function agentRequesterRoleHash(): Hex {
  return keccak256(toBytes(AGENT_REQUESTER_ROLE_NAME));
}

/**
 * True when a permission bitmap includes one TxAction bit.
 * Inputs: bitmap and action index. Output: boolean. Errors: none.
 */
function bitmapCovers(bitmap: number | bigint, action: number): boolean {
  const value = typeof bitmap === "bigint" ? bitmap : BigInt(bitmap);
  return (value & (BigInt(1) << BigInt(action))) !== BigInt(0);
}

/**
 * Finds one granted selector on a role.
 * Inputs: permission rows and selector. Output: the row or undefined. Errors: none.
 */
function permissionFor(rows: RolePermission[], selector: Hex): RolePermission | undefined {
  return rows.find((row) => row.functionSelector.toLowerCase() === selector.toLowerCase());
}

/**
 * Configures AGENT_REQUESTER and, when a token is set, allowlists it.
 * Inputs: owner, agent, and broadcaster keys plus the account. Output: tx hashes.
 * Errors: throws when roles collide, or a batch does not complete. Never logs private keys.
 */
export async function configurePayoutAgent(
  input: ConfigurePayoutAgentInput,
): Promise<ConfigurePayoutAgentResult> {
  const sdk = (await import("@bloxchain/sdk")) as unknown as SdkBits;
  const ownerAccount = privateKeyToAccount(input.ownerPrivateKey);
  const agentAccount = privateKeyToAccount(input.agentPrivateKey);
  const broadcasterAccount = privateKeyToAccount(input.broadcasterPrivateKey);
  const owner = ownerAccount.address;
  const agent = agentAccount.address;
  const broadcaster = broadcasterAccount.address;
  const accountAddress = getAddress(input.accountAddress);

  if (
    agent.toLowerCase() === owner.toLowerCase() ||
    agent.toLowerCase() === broadcaster.toLowerCase()
  ) {
    throw new Error("The agent signer must differ from the owner and the broadcaster");
  }
  if (broadcaster.toLowerCase() === owner.toLowerCase()) {
    throw new Error("The broadcaster must differ from the owner");
  }

  const publicClient = createPublicClient({
    chain: sepolia,
    transport: http(input.rpcUrl, { timeout: 60_000 }),
  });
  const ownerWallet = createWalletClient({
    account: ownerAccount,
    chain: sepolia,
    transport: http(input.rpcUrl, { timeout: 60_000 }),
  });
  const broadcasterWallet = createWalletClient({
    account: broadcasterAccount,
    chain: sepolia,
    transport: http(input.rpcUrl, { timeout: 60_000 }),
  });

  const gasTxHash = await fundBroadcasterGas(publicClient, ownerWallet, broadcaster);

  const rbac = new sdk.RuntimeRBAC(publicClient, broadcasterWallet, accountAddress, sepolia);
  const guard = new sdk.GuardController(publicClient, broadcasterWallet, accountAddress, sepolia);
  rbac.setReadSender(owner);
  guard.setReadSender(owner);

  const roleHash = agentRequesterRoleHash();
  const transferSelector = sdk.EngineBlox.ERC20_TRANSFER_SELECTOR;
  const approveSelector = sdk.GUARD_CONTROLLER_FUNCTION_SELECTORS.REQUEST_AND_APPROVE_EXECUTION_SELECTOR;

  const roleActions = await agentRoleActions({
    sdk,
    publicClient,
    accountAddress,
    rbac,
    guard,
    roleHash,
    agent,
    transferSelector,
    approveSelector,
  });
  const broadcasterActions = await missingGrant({
    sdk,
    publicClient,
    accountAddress,
    rbac,
    guard,
    roleHash: sdk.EngineBlox.BROADCASTER_ROLE,
    selector: transferSelector,
    actionBit: sdk.TxAction.EXECUTE_META_REQUEST_AND_APPROVE,
  });

  const roleTxHash = await submitRoleBatch({
    sdk,
    publicClient,
    accountAddress,
    owner,
    ownerPrivateKey: input.ownerPrivateKey,
    broadcaster,
    rbac,
    actions: [...roleActions, ...broadcasterActions],
  });

  let whitelistTxHash: Hex | null = null;
  if (input.payoutToken && isAddress(input.payoutToken)) {
    const token = getAddress(input.payoutToken);
    const listed = await guard.getFunctionWhitelistTargets(transferSelector, owner);
    const already = listed.some((item) => item.toLowerCase() === token.toLowerCase());
    if (!already) {
      whitelistTxHash = await submitGuardBatch({
        sdk,
        publicClient,
        accountAddress,
        owner,
        ownerPrivateKey: input.ownerPrivateKey,
        broadcaster,
        guard,
        token,
        transferSelector,
      });
    }
  }

  return {
    accountAddress,
    agent,
    broadcaster,
    roleHash,
    roleTxHash,
    whitelistTxHash,
    gasTxHash,
  };
}

/**
 * Sends a little Sepolia ETH to the broadcaster when it cannot pay gas.
 * Inputs: client, owner wallet, broadcaster. Output: tx hash or null. Errors: throws on send failure.
 */
async function fundBroadcasterGas(
  publicClient: PublicClient,
  ownerWallet: ReturnType<typeof createWalletClient>,
  broadcaster: Address,
): Promise<Hex | null> {
  const balance = await publicClient.getBalance({ address: broadcaster });
  const minimum = BigInt(5) * BigInt(10) ** BigInt(15);
  if (balance >= minimum) return null;
  const hash = await ownerWallet.sendTransaction({
    account: ownerWallet.account!,
    chain: sepolia,
    to: broadcaster,
    value: BigInt(15) * BigInt(10) ** BigInt(15),
  });
  await publicClient.waitForTransactionReceipt({ hash });
  return hash;
}

/**
 * Creates the agent role, adds its wallet, and grants sign rights.
 * Inputs: readers and selectors. Output: role actions. Errors: throws when a schema read fails.
 */
async function agentRoleActions(input: {
  sdk: SdkBits;
  publicClient: PublicClient;
  accountAddress: Address;
  rbac: RoleReader;
  guard: FunctionSchemaReader;
  roleHash: Hex;
  agent: Address;
  transferSelector: Hex;
  approveSelector: Hex;
}): Promise<EncodedAction[]> {
  const actions: EncodedAction[] = [];
  let permissions: RolePermission[] = [];
  try {
    await input.rbac.getRole(input.roleHash);
    const wallets = await input.rbac.getAuthorizedWallets(input.roleHash);
    const hasAgent = wallets.some((wallet) => wallet.toLowerCase() === input.agent.toLowerCase());
    if (!hasAgent) {
      actions.push({
        actionType: input.sdk.RoleConfigActionType.ADD_WALLET,
        data: input.sdk.encodeAddWallet(
          input.publicClient,
          input.accountAddress,
          input.roleHash,
          input.agent,
        ),
      });
    }
    permissions = await input.rbac.getActiveRolePermissions(input.roleHash);
  } catch {
    actions.push({
      actionType: input.sdk.RoleConfigActionType.CREATE_ROLE,
      data: input.sdk.encodeCreateRole(
        input.publicClient,
        input.accountAddress,
        AGENT_REQUESTER_ROLE_NAME,
        BigInt(1),
      ),
    });
    actions.push({
      actionType: input.sdk.RoleConfigActionType.ADD_WALLET,
      data: input.sdk.encodeAddWallet(
        input.publicClient,
        input.accountAddress,
        input.roleHash,
        input.agent,
      ),
    });
  }

  for (const selector of [input.transferSelector, input.approveSelector]) {
    const grant = await grantChange({
      sdk: input.sdk,
      publicClient: input.publicClient,
      accountAddress: input.accountAddress,
      guard: input.guard,
      roleHash: input.roleHash,
      selector,
      actionBit: input.sdk.TxAction.SIGN_META_REQUEST_AND_APPROVE,
      permissions,
    });
    actions.push(...grant);
  }
  return actions;
}

/**
 * Grants one missing action bit on a role that already exists.
 * Inputs: role, selector, and bit. Output: actions. Errors: throws when permissions cannot be read.
 */
async function missingGrant(input: {
  sdk: SdkBits;
  publicClient: PublicClient;
  accountAddress: Address;
  rbac: Pick<RoleReader, "getActiveRolePermissions">;
  guard: FunctionSchemaReader;
  roleHash: Hex;
  selector: Hex;
  actionBit: number;
}): Promise<EncodedAction[]> {
  const permissions = await input.rbac.getActiveRolePermissions(input.roleHash);
  return grantChange({ ...input, permissions });
}

/**
 * Builds add, or remove-then-add, for one selector.
 * Inputs: current permissions and the required bit. Output: actions. Errors: throws when handler resolution fails.
 */
async function grantChange(input: {
  sdk: SdkBits;
  publicClient: PublicClient;
  accountAddress: Address;
  guard: FunctionSchemaReader;
  roleHash: Hex;
  selector: Hex;
  actionBit: number;
  permissions: RolePermission[];
}): Promise<EncodedAction[]> {
  const current = permissionFor(input.permissions, input.selector);
  if (current && bitmapCovers(current.grantedActionsBitmap, input.actionBit)) return [];
  const handlers = await input.sdk.resolveHandlerForSelectors(input.guard, input.selector);
  const actions: EncodedAction[] = [];
  if (current) {
    actions.push({
      actionType: input.sdk.RoleConfigActionType.REMOVE_FUNCTION_FROM_ROLE,
      data: input.sdk.encodeRemoveFunctionFromRole(
        input.publicClient,
        input.accountAddress,
        input.roleHash,
        input.selector,
      ),
    });
  }
  actions.push({
    actionType: input.sdk.RoleConfigActionType.ADD_FUNCTION_TO_ROLE,
    data: input.sdk.encodeAddFunctionToRole(input.publicClient, input.accountAddress, input.roleHash, {
      functionSelector: input.selector,
      grantedActionsBitmap: 1 << input.actionBit,
      handlerForSelectors: handlers,
    }),
  });
  return actions;
}

type TxBit = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

interface BatchSender {
  createMetaTxParams: (
    handler: Address,
    selector: Hex,
    action: TxBit,
    deadline: bigint,
    maxGasPrice: bigint,
    signer: Address,
  ) => Promise<unknown>;
  waitForTransactionAndAssertInner: (result: {
    hash: Hex;
    wait: () => Promise<unknown>;
  }) => Promise<unknown>;
}

/**
 * Owner-signs and broadcaster-submits the role batch.
 * Inputs: actions. Output: tx hash, or null when nothing changed. Errors: throws when the inner batch fails.
 */
async function submitRoleBatch(input: {
  sdk: SdkBits;
  publicClient: PublicClient;
  accountAddress: Address;
  owner: Address;
  ownerPrivateKey: Hex;
  broadcaster: Address;
  rbac: BatchSender & {
    roleConfigBatchRequestAndApprove: (
      metaTx: unknown,
      options: { from: Address; gas?: bigint },
    ) => Promise<{ hash: Hex; wait: () => Promise<unknown> }>;
  };
  actions: EncodedAction[];
}): Promise<Hex | null> {
  if (input.actions.length === 0) return null;
  return submitBatch({
    sdk: input.sdk,
    publicClient: input.publicClient,
    accountAddress: input.accountAddress,
    owner: input.owner,
    ownerPrivateKey: input.ownerPrivateKey,
    executionParams: input.sdk.roleConfigBatchExecutionParams(
      input.publicClient,
      input.accountAddress,
      input.actions,
    ),
    operationType: input.sdk.RUNTIME_RBAC_OPERATION_TYPES.ROLE_CONFIG_BATCH as Hex,
    executeSelector: input.sdk.RUNTIME_RBAC_FUNCTION_SELECTORS.ROLE_CONFIG_BATCH_EXECUTE_SELECTOR,
    metaSelector: input.sdk.RUNTIME_RBAC_FUNCTION_SELECTORS.ROLE_CONFIG_BATCH_META_SELECTOR,
    createParams: input.rbac.createMetaTxParams.bind(input.rbac),
    submit: (metaTx) =>
      input.rbac.roleConfigBatchRequestAndApprove(metaTx, {
        from: input.broadcaster,
        gas: OUTER_GAS,
      }),
    waitInner: input.rbac.waitForTransactionAndAssertInner.bind(input.rbac),
  });
}

/**
 * Allowlists the payout token for ERC-20 transfer.
 * Inputs: token and selectors. Output: tx hash. Errors: throws when the inner batch fails.
 */
async function submitGuardBatch(input: {
  sdk: SdkBits;
  publicClient: PublicClient;
  accountAddress: Address;
  owner: Address;
  ownerPrivateKey: Hex;
  broadcaster: Address;
  guard: BatchSender & {
    guardConfigBatchRequestAndApprove: (
      metaTx: unknown,
      options: { from: Address; gas?: bigint },
    ) => Promise<{ hash: Hex; wait: () => Promise<unknown> }>;
  };
  token: Address;
  transferSelector: Hex;
}): Promise<Hex> {
  return submitBatch({
    sdk: input.sdk,
    publicClient: input.publicClient,
    accountAddress: input.accountAddress,
    owner: input.owner,
    ownerPrivateKey: input.ownerPrivateKey,
    executionParams: input.sdk.guardConfigBatchExecutionParams(input.publicClient, input.accountAddress, [
      {
        actionType: input.sdk.GuardConfigActionType.ADD_TARGET_TO_WHITELIST,
        data: input.sdk.encodeAddTargetToWhitelist(
          input.publicClient,
          input.accountAddress,
          input.transferSelector,
          input.token,
        ),
      },
    ]),
    operationType: input.sdk.GUARD_CONTROLLER_OPERATION_TYPES.CONTROLLER_CONFIG_BATCH as Hex,
    executeSelector: input.sdk.GUARD_CONTROLLER_FUNCTION_SELECTORS.GUARD_CONFIG_BATCH_EXECUTE_SELECTOR,
    metaSelector: input.sdk.GUARD_CONTROLLER_FUNCTION_SELECTORS.GUARD_CONFIG_BATCH_META_SELECTOR,
    createParams: input.guard.createMetaTxParams.bind(input.guard),
    submit: (metaTx) =>
      input.guard.guardConfigBatchRequestAndApprove(metaTx, {
        from: input.broadcaster,
        gas: OUTER_GAS,
      }),
    waitInner: input.guard.waitForTransactionAndAssertInner.bind(input.guard),
  });
}

/**
 * Signs one config batch with the owner key and submits it with the broadcaster.
 * Inputs: execution params and selectors. Output: tx hash. Errors: throws when the account reverts inside the transaction.
 */
async function submitBatch(input: {
  sdk: SdkBits;
  publicClient: PublicClient;
  accountAddress: Address;
  owner: Address;
  ownerPrivateKey: Hex;
  executionParams: Hex;
  operationType: Hex;
  executeSelector: Hex;
  metaSelector: Hex;
  createParams: (
    handler: Address,
    selector: Hex,
    action: TxBit,
    deadline: bigint,
    maxGasPrice: bigint,
    signer: Address,
  ) => Promise<unknown>;
  submit: (metaTx: unknown) => Promise<{ hash: Hex; wait: () => Promise<unknown> }>;
  waitInner: (result: { hash: Hex; wait: () => Promise<unknown> }) => Promise<unknown>;
}): Promise<Hex> {
  const deadline = await input.sdk.metaTxDeadlineFor(input.publicClient, 3600);
  const maxGasPrice = BigInt(500) * BigInt(10) ** BigInt(9);
  const metaTxParams = await input.createParams(
    input.accountAddress,
    input.metaSelector,
    input.sdk.TxAction.SIGN_META_REQUEST_AND_APPROVE,
    deadline,
    maxGasPrice,
    input.owner,
  );
  const signer = new input.sdk.MetaTransactionSigner(
    input.publicClient,
    undefined,
    input.accountAddress,
    sepolia,
  );
  const unsigned = await signer.createUnsignedMetaTransactionForNew(
    {
      requester: input.owner,
      target: input.accountAddress,
      value: BigInt(0),
      gasLimit: INNER_GAS,
      operationType: input.operationType,
      executionSelector: input.executeSelector,
      executionParams: input.executionParams,
    },
    metaTxParams,
  );
  const signed = await signer.signMetaTransaction(unsigned, input.owner, input.ownerPrivateKey);
  const sent = await input.submit(signed);
  await input.waitInner(sent);
  return sent.hash;
}

/** The SDK pieces this module calls. Kept narrow so the dynamic import stays in one place. */
interface SdkBits {
  EngineBlox: { ERC20_TRANSFER_SELECTOR: Hex; BROADCASTER_ROLE: Hex };
  GuardConfigActionType: { ADD_TARGET_TO_WHITELIST: number };
  GuardController: new (
    client: PublicClient,
    wallet: ReturnType<typeof createWalletClient>,
    account: Address,
    chain: typeof sepolia,
  ) => FunctionSchemaReader &
    BatchSender & {
      setReadSender: (address: Address) => void;
      getFunctionWhitelistTargets: (selector: Hex, readAs?: Address) => Promise<Address[]>;
      guardConfigBatchRequestAndApprove: (
        metaTx: unknown,
        options: { from: Address; gas?: bigint },
      ) => Promise<{ hash: Hex; wait: () => Promise<unknown> }>;
    };
  GUARD_CONTROLLER_FUNCTION_SELECTORS: {
    REQUEST_AND_APPROVE_EXECUTION_SELECTOR: Hex;
    GUARD_CONFIG_BATCH_EXECUTE_SELECTOR: Hex;
    GUARD_CONFIG_BATCH_META_SELECTOR: Hex;
  };
  GUARD_CONTROLLER_OPERATION_TYPES: { CONTROLLER_CONFIG_BATCH: string };
  MetaTransactionSigner: new (
    client: PublicClient,
    wallet: undefined,
    account: Address,
    chain: typeof sepolia,
  ) => MetaSigner;
  RoleConfigActionType: {
    CREATE_ROLE: number;
    ADD_WALLET: number;
    ADD_FUNCTION_TO_ROLE: number;
    REMOVE_FUNCTION_FROM_ROLE: number;
  };
  ROLES: { BROADCASTER_ROLE: string };
  RuntimeRBAC: new (
    client: PublicClient,
    wallet: ReturnType<typeof createWalletClient>,
    account: Address,
    chain: typeof sepolia,
  ) => RoleReader &
    BatchSender & {
      setReadSender: (address: Address) => void;
      roleConfigBatchRequestAndApprove: (
        metaTx: unknown,
        options: { from: Address; gas?: bigint },
      ) => Promise<{ hash: Hex; wait: () => Promise<unknown> }>;
    };
  RUNTIME_RBAC_FUNCTION_SELECTORS: {
    ROLE_CONFIG_BATCH_EXECUTE_SELECTOR: Hex;
    ROLE_CONFIG_BATCH_META_SELECTOR: Hex;
  };
  RUNTIME_RBAC_OPERATION_TYPES: { ROLE_CONFIG_BATCH: string };
  TxAction: { SIGN_META_REQUEST_AND_APPROVE: TxBit; EXECUTE_META_REQUEST_AND_APPROVE: TxBit };
  encodeAddFunctionToRole: (
    client: PublicClient,
    account: Address,
    roleHash: Hex,
    permission: { functionSelector: Hex; grantedActionsBitmap: number; handlerForSelectors?: readonly Hex[] },
  ) => Hex;
  encodeAddTargetToWhitelist: (
    client: PublicClient,
    account: Address,
    selector: Hex,
    target: Address,
  ) => Hex;
  encodeAddWallet: (client: PublicClient, account: Address, roleHash: Hex, wallet: Address) => Hex;
  encodeCreateRole: (client: PublicClient, account: Address, name: string, maxWallets: bigint) => Hex;
  encodeRemoveFunctionFromRole: (
    client: PublicClient,
    account: Address,
    roleHash: Hex,
    selector: Hex,
  ) => Hex;
  guardConfigBatchExecutionParams: (client: PublicClient, account: Address, actions: EncodedAction[]) => Hex;
  metaTxDeadlineFor: (client: PublicClient, ttlSeconds: number) => Promise<bigint>;
  resolveHandlerForSelectors: (reader: FunctionSchemaReader, selector: Hex) => Promise<Hex[]>;
  roleConfigBatchExecutionParams: (client: PublicClient, account: Address, actions: EncodedAction[]) => Hex;
}
