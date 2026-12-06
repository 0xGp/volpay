/**
 * Agent signs an ERC-20 transfer request. Broadcaster submits it.
 * Never invents a hash. Never logs private keys.
 */
import {
  createPublicClient,
  createWalletClient,
  encodeAbiParameters,
  getAddress,
  http,
  isAddress,
  keccak256,
  parseAbiParameters,
  toBytes,
  type Address,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";

/** Inner gas for one ERC-20 transfer through the governed account. */
const INNER_GAS = BigInt(800_000);

/**
 * Outer gas. Estimation stops when the outer call succeeds, so the inner
 * transfer needs an explicit cap that cannot shrink below the work.
 */
const OUTER_GAS = BigInt(3_000_000);

export interface SubmitPayoutInput {
  agentPrivateKey: Hex;
  broadcasterPrivateKey: Hex;
  accountAddress: Address;
  rpcUrl: string;
  tokenAddress: Address;
  /** Resolved worker payout address. */
  payee: Address;
  /** Whole USD dollars. $1 = 1 whole token. */
  amountUsd: number;
  /** Token decimals (USDC = 6). */
  decimals: number;
}

export type SubmitPayoutResult =
  | { ok: true; txHash: Hex }
  | { ok: false; error: string; txHash?: Hex };

type TxBit = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

interface SdkBits {
  EngineBlox: { ERC20_TRANSFER_SELECTOR: Hex };
  GuardController: new (
    client: ReturnType<typeof createPublicClient>,
    wallet: ReturnType<typeof createWalletClient>,
    account: Address,
    chain: typeof sepolia,
  ) => {
    createMetaTxParams: (
      handler: Address,
      selector: Hex,
      action: TxBit,
      deadline: bigint,
      maxGasPrice: bigint,
      signer: Address,
    ) => Promise<unknown>;
    requestAndApproveExecution: (
      metaTx: unknown,
      options: { from: Address; gas?: bigint },
    ) => Promise<{ hash: Hex; wait: () => Promise<unknown> }>;
    waitForTransactionAndAssertInner: (result: {
      hash: Hex;
      wait: () => Promise<unknown>;
    }) => Promise<unknown>;
  };
  GUARD_CONTROLLER_FUNCTION_SELECTORS: {
    REQUEST_AND_APPROVE_EXECUTION_SELECTOR: Hex;
  };
  MetaTransactionSigner: new (
    client: ReturnType<typeof createPublicClient>,
    wallet: undefined,
    account: Address,
    chain: typeof sepolia,
  ) => {
    createUnsignedMetaTransactionForNew: (tx: unknown, params: unknown) => Promise<unknown>;
    signMetaTransaction: (unsigned: unknown, signer: Address, key: Hex) => Promise<unknown>;
  };
  TxAction: { SIGN_META_REQUEST_AND_APPROVE: TxBit };
  metaTxDeadlineFor: (
    client: ReturnType<typeof createPublicClient>,
    ttlSeconds: number,
  ) => Promise<bigint>;
}

/**
 * Token units for a whole-dollar bounty. $1 = 1 whole token.
 * Inputs: dollars and decimals. Output: base units. Errors: throws when dollars are not a positive integer.
 */
export function payoutTokenUnits(amountUsd: number, decimals: number): bigint {
  if (!Number.isInteger(amountUsd) || amountUsd < 1) {
    throw new Error("Bounty must be a whole dollar amount of at least $1");
  }
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 36) {
    throw new Error("Token decimals are invalid");
  }
  return BigInt(amountUsd) * BigInt(10) ** BigInt(decimals);
}

/**
 * Operation type hash for ERC-20 transfer on a BasicAccount.
 * Inputs: none. Output: bytes32. Errors: none.
 */
export function erc20TransferOperationType(): Hex {
  return keccak256(toBytes("ERC20_TRANSFER"));
}

/**
 * True when the agent, broadcaster, account, RPC, and payout token are all set.
 * Inputs: process env. Output: boolean. Errors: none. Never logs secret values.
 */
export function isRelaySubmitReady(): boolean {
  const token =
    process.env.PAYOUT_TOKEN_ADDRESS?.trim() ||
    process.env.NEXT_PUBLIC_PAYOUT_TOKEN_ADDRESS?.trim() ||
    "";
  return Boolean(
    process.env.BLOXCHAIN_ACCOUNT_ADDRESS?.trim() &&
      process.env.BLOXCHAIN_AGENT_SIGNER_PRIVATE_KEY?.trim() &&
      process.env.BLOXCHAIN_RELAY_BROADCASTER_PRIVATE_KEY?.trim() &&
      process.env.SEPOLIA_RPC_URL?.trim() &&
      isAddress(token),
  );
}

/**
 * Reads a 32-byte private key from env.
 * Inputs: env name. Output: hex key. Errors: throws when missing or malformed.
 */
function readPrivateKey(name: string): Hex {
  const raw = process.env[name]?.trim() ?? "";
  if (!raw) throw new Error(`${name} is not set`);
  const pk = (raw.startsWith("0x") ? raw : `0x${raw}`) as Hex;
  if (!/^0x[0-9a-fA-F]{64}$/.test(pk)) {
    throw new Error(`${name} must be a 32-byte hex private key`);
  }
  return pk;
}

/**
 * Builds submit input from env for one resolved payee and bounty.
 * Inputs: payee and amount. Output: submit input. Errors: throws when env is incomplete.
 */
export function submitPayoutInputFromEnv(input: {
  payee: Address;
  amountUsd: number;
}): SubmitPayoutInput {
  const account = process.env.BLOXCHAIN_ACCOUNT_ADDRESS?.trim() ?? "";
  const rpcUrl = process.env.SEPOLIA_RPC_URL?.trim() ?? "";
  const token =
    process.env.PAYOUT_TOKEN_ADDRESS?.trim() ||
    process.env.NEXT_PUBLIC_PAYOUT_TOKEN_ADDRESS?.trim() ||
    "";
  if (!isAddress(account)) throw new Error("BLOXCHAIN_ACCOUNT_ADDRESS is not set");
  if (!rpcUrl) throw new Error("SEPOLIA_RPC_URL is not set");
  if (!isAddress(token)) throw new Error("Payout token address is not set");
  const decimals = Number(process.env.PAYOUT_TOKEN_DECIMALS || "6");
  return {
    agentPrivateKey: readPrivateKey("BLOXCHAIN_AGENT_SIGNER_PRIVATE_KEY"),
    broadcasterPrivateKey: readPrivateKey("BLOXCHAIN_RELAY_BROADCASTER_PRIVATE_KEY"),
    accountAddress: getAddress(account),
    rpcUrl,
    tokenAddress: getAddress(token),
    payee: getAddress(input.payee),
    amountUsd: input.amountUsd,
    decimals,
  };
}

/**
 * Signs and broadcasts one ERC-20 payout from the governed account.
 * Inputs: agent and broadcaster keys, token, payee, amount. Output: tx hash or a failure reason.
 * Errors: returns ok:false for caught chain failures. Never logs private keys.
 */
export async function submitErc20Payout(
  input: SubmitPayoutInput,
): Promise<SubmitPayoutResult> {
  if (input.payee.toLowerCase() === input.accountAddress.toLowerCase()) {
    return { ok: false, error: "Payee cannot be the governed account" };
  }
  const amount = payoutTokenUnits(input.amountUsd, input.decimals);
  const sdk = (await import("@bloxchain/sdk")) as unknown as SdkBits;
  const agentAccount = privateKeyToAccount(input.agentPrivateKey);
  const broadcasterAccount = privateKeyToAccount(input.broadcasterPrivateKey);
  const agent = agentAccount.address;
  const broadcaster = broadcasterAccount.address;

  if (
    agent.toLowerCase() === broadcaster.toLowerCase() ||
    agent.toLowerCase() === input.accountAddress.toLowerCase()
  ) {
    return {
      ok: false,
      error: "The agent signer must differ from the broadcaster and the account",
    };
  }

  const publicClient = createPublicClient({
    chain: sepolia,
    transport: http(input.rpcUrl, { timeout: 60_000 }),
  });
  const broadcasterWallet = createWalletClient({
    account: broadcasterAccount,
    chain: sepolia,
    transport: http(input.rpcUrl, { timeout: 60_000 }),
  });
  const guard = new sdk.GuardController(
    publicClient,
    broadcasterWallet,
    input.accountAddress,
    sepolia,
  );

  const executionParams = encodeAbiParameters(parseAbiParameters("address, uint256"), [
    input.payee,
    amount,
  ]);
  const deadline = await sdk.metaTxDeadlineFor(publicClient, 3600);
  const maxGasPrice = BigInt(500) * BigInt(10) ** BigInt(9);
  const metaTxParams = await guard.createMetaTxParams(
    input.accountAddress,
    sdk.GUARD_CONTROLLER_FUNCTION_SELECTORS.REQUEST_AND_APPROVE_EXECUTION_SELECTOR,
    sdk.TxAction.SIGN_META_REQUEST_AND_APPROVE,
    deadline,
    maxGasPrice,
    agent,
  );
  const signer = new sdk.MetaTransactionSigner(
    publicClient,
    undefined,
    input.accountAddress,
    sepolia,
  );
  const unsigned = await signer.createUnsignedMetaTransactionForNew(
    {
      requester: agent,
      target: input.tokenAddress,
      value: BigInt(0),
      gasLimit: INNER_GAS,
      operationType: erc20TransferOperationType(),
      executionSelector: sdk.EngineBlox.ERC20_TRANSFER_SELECTOR,
      executionParams,
    },
    metaTxParams,
  );
  const signed = await signer.signMetaTransaction(unsigned, agent, input.agentPrivateKey);

  try {
    const sent = await guard.requestAndApproveExecution(signed, {
      from: broadcaster,
      gas: OUTER_GAS,
    });
    await guard.waitForTransactionAndAssertInner(sent);
    return { ok: true, txHash: sent.hash };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Payout submit failed";
    const hash =
      typeof error === "object" &&
      error !== null &&
      "hash" in error &&
      typeof (error as { hash: unknown }).hash === "string"
        ? ((error as { hash: string }).hash as Hex)
        : undefined;
    return { ok: false, error: message, txHash: hash };
  }
}
