/**
 * Mint a Sepolia BasicAccount via the official BasicFactory (research 08 / Bloxchain docs).
 * Owner must be the sending EOA. Broadcaster and Recovery must differ from Owner.
 *
 * Uses dynamic `import()` so scripts run under tsx (SDK is ESM-only).
 */
import {
  createPublicClient,
  createWalletClient,
  http,
  type Address,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";

export interface MintBasicAccountInput {
  /** Owner / minter private key (never log). */
  ownerPrivateKey: Hex;
  /** Broadcaster address (relay). */
  broadcaster: Address;
  /** Recovery address (backup). */
  recovery: Address;
  /** Time lock in seconds (BasicAccount: 1 day … 90 days). Default 1 day. */
  timeLockPeriodSec?: bigint;
  /** Deterministic index (default 0). */
  index?: bigint;
  /** Sepolia RPC URL. */
  rpcUrl: string;
}

export interface MintBasicAccountResult {
  accountAddress: Address;
  factoryAddress: Address;
  txHash: Hex;
  owner: Address;
  broadcaster: Address;
  recovery: Address;
  explorerUrl: string;
}

/**
 * Mints a BasicAccount on Sepolia with Owner = sender.
 * Inputs: mint params. Output: account address + tx hash.
 * Errors: throws when RPC/key/roles invalid or mint reverts.
 */
export async function mintBasicAccountOnSepolia(
  input: MintBasicAccountInput,
): Promise<MintBasicAccountResult> {
  const [
    { default: officialAddresses },
    {
      BasicFactory,
      basicFactorySendGasLimit,
      getOfficialBasicMint,
      resolveOfficialNetwork,
    },
  ] = await Promise.all([
    import("@bloxchain/contracts/official-deployed-addresses.json", {
      with: { type: "json" },
    }),
    import("@bloxchain/sdk"),
  ]);

  const ownerAccount = privateKeyToAccount(input.ownerPrivateKey);
  const owner = ownerAccount.address;
  if (input.broadcaster.toLowerCase() === owner.toLowerCase()) {
    throw new Error("Broadcaster must differ from Owner");
  }
  if (input.recovery.toLowerCase() === owner.toLowerCase()) {
    throw new Error("Recovery must differ from Owner");
  }
  if (input.broadcaster.toLowerCase() === input.recovery.toLowerCase()) {
    throw new Error("Broadcaster must differ from Recovery");
  }

  // JSON import widens string unions; SDK type is stricter than the JSON module type.
  const network = resolveOfficialNetwork(
    officialAddresses as Parameters<typeof resolveOfficialNetwork>[0],
    "sepolia",
  );
  const mint = getOfficialBasicMint(network);
  const sendGasLimit = basicFactorySendGasLimit(network);

  const publicClient = createPublicClient({
    chain: sepolia,
    transport: http(input.rpcUrl, { timeout: 60_000 }),
  });
  const walletClient = createWalletClient({
    account: ownerAccount,
    chain: sepolia,
    transport: http(input.rpcUrl, { timeout: 60_000 }),
  });

  const factory = new BasicFactory(
    publicClient,
    walletClient,
    mint.factory,
    sepolia,
    sendGasLimit,
  );

  const timeLockPeriodSec = input.timeLockPeriodSec ?? BigInt(24 * 60 * 60);
  const index = input.index ?? BigInt(0);

  const predicted = await factory.predictClone({
    deployer: owner,
    initialOwner: owner,
    index,
  });

  const result = await factory.cloneBloxDeterministic(
    {
      initialOwner: owner,
      broadcaster: input.broadcaster,
      recovery: input.recovery,
      timeLockPeriodSec,
      index,
    },
    { from: owner, gas: sendGasLimit },
  );

  const receipt = await result.wait();
  const fromLog = factory.cloneAddressFromReceipt(receipt);
  const accountAddress = (fromLog ?? predicted) as Address;
  return {
    accountAddress,
    factoryAddress: mint.factory,
    txHash: result.hash as Hex,
    owner,
    broadcaster: input.broadcaster,
    recovery: input.recovery,
    explorerUrl: `https://sepolia.etherscan.io/tx/${result.hash}`,
  };
}
