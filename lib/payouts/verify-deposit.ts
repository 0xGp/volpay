/**
 * Checks that a Sepolia receipt credits one organiser and nobody else.
 * The Particle account is shared. The ledger credit follows the sending wallet.
 */
import { createPublicClient, getAddress, http, isAddress, type Hex } from "viem";
import { sepolia } from "viem/chains";

const TRANSFER_TOPIC =
  "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

export interface TransferLog {
  address: string;
  topics: string[];
  data: string;
}

/**
 * Token units a USD bounty amount requires. $1 counts as 1 whole token.
 * Inputs: whole dollars and token decimals. Output: base units. Errors: none.
 */
export function requiredTokenUnits(amountUsd: number, decimals: number): bigint {
  return BigInt(amountUsd) * BigInt(10) ** BigInt(decimals);
}

/**
 * Whole dollars credited from a token transfer. $1 = 1 whole token. Dust below $1 is ignored.
 * Inputs: base units and decimals. Output: whole dollars. Errors: none.
 */
export function wholeDollarsFromTokenUnits(units: bigint, decimals: number): number {
  if (units <= BigInt(0) || decimals < 0) return 0;
  const whole = units / BigInt(10) ** BigInt(decimals);
  if (whole > BigInt(Number.MAX_SAFE_INTEGER)) return Number.MAX_SAFE_INTEGER;
  return Number(whole);
}

/**
 * Reads a 32-byte indexed address out of a log topic.
 * Inputs: topic hex. Output: checksum address or null. Errors: none.
 */
function addressFromTopic(topic: string | undefined): string | null {
  if (!topic || topic.length < 42) return null;
  const raw = `0x${topic.slice(-40)}`;
  return isAddress(raw) ? getAddress(raw) : null;
}

/**
 * Sums ERC-20 transfers from one wallet to the treasury in a receipt.
 * Inputs: logs plus the token, treasury, and sender. Output: base units. Errors: none.
 */
export function transferredTokenUnits(input: {
  logs: TransferLog[];
  token: string;
  treasury: string;
  from: string;
}): bigint {
  if (!isAddress(input.token) || !isAddress(input.treasury) || !isAddress(input.from)) {
    return BigInt(0);
  }
  const token = getAddress(input.token);
  const treasury = getAddress(input.treasury);
  const from = getAddress(input.from);
  let total = BigInt(0);
  for (const log of input.logs) {
    if (!isAddress(log.address) || getAddress(log.address) !== token) continue;
    if (log.topics[0]?.toLowerCase() !== TRANSFER_TOPIC) continue;
    if (addressFromTopic(log.topics[1]) !== from) continue;
    if (addressFromTopic(log.topics[2]) !== treasury) continue;
    try {
      total += BigInt(log.data);
    } catch {
      continue;
    }
  }
  return total;
}

/**
 * Accepts a receipt only when this organiser's wallet funded the treasury enough.
 * Inputs: logs, addresses, and the USD being credited. Output: ok or a reason.
 * Errors: none.
 */
export function depositCoversOrganiser(input: {
  logs: TransferLog[];
  token: string;
  treasury: string;
  from: string;
  amountUsd: number;
  decimals: number;
}): { ok: true } | { ok: false; error: string } {
  if (!Number.isInteger(input.amountUsd) || input.amountUsd < 1) {
    return { ok: false, error: "Enter a whole dollar amount of at least $1." };
  }
  const sent = transferredTokenUnits(input);
  const needed = requiredTokenUnits(input.amountUsd, input.decimals);
  if (sent < needed) {
    return {
      ok: false,
      error:
        "That transaction does not send enough of the payout token from your linked wallet to the Particle account.",
    };
  }
  return { ok: true };
}

/**
 * Loads a receipt and reads how many whole dollars this organiser deposited.
 * The amount comes from the Transfer log, not from a typed dollar field.
 * Inputs: tx hash, sender, token, treasury, RPC. Output: dollars or a reason.
 * Errors: returns a reason. Never logs the RPC URL.
 */
export async function verifyDepositOnSepolia(input: {
  txHash: string;
  from: string;
  token: string;
  treasury: string;
  rpcUrl: string;
  decimals: number;
  /** Optional floor the transfer must cover. When omitted, any whole dollar counts. */
  amountUsd?: number;
}): Promise<{ ok: true; amountUsd: number } | { ok: false; error: string }> {
  if (!/^0x[0-9a-fA-F]{64}$/.test(input.txHash)) {
    return { ok: false, error: "Enter the Sepolia transaction hash of your deposit." };
  }
  const client = createPublicClient({
    chain: sepolia,
    transport: http(input.rpcUrl),
  });
  const receipt = await client.getTransactionReceipt({ hash: input.txHash as Hex });
  if (receipt.status !== "success") {
    return { ok: false, error: "That deposit transaction failed on Sepolia." };
  }
  const logs = receipt.logs.map((log) => ({
    address: log.address,
    topics: log.topics.map((topic) => topic),
    data: log.data,
  }));
  const sent = transferredTokenUnits({
    logs,
    token: input.token,
    treasury: input.treasury,
    from: input.from,
  });
  const amountUsd = wholeDollarsFromTokenUnits(sent, input.decimals);
  if (amountUsd < 1) {
    return {
      ok: false,
      error:
        "That transaction does not send at least $1 of the payout token from your linked wallet to the Particle account.",
    };
  }
  if (input.amountUsd !== undefined) {
    const covered = depositCoversOrganiser({
      logs,
      token: input.token,
      treasury: input.treasury,
      from: input.from,
      amountUsd: input.amountUsd,
      decimals: input.decimals,
    });
    if (!covered.ok) return covered;
  }
  return { ok: true, amountUsd };
}
