import { createHash } from "node:crypto";

const SANDBOX_PROCESS_URL = "https://sandbox.payfast.co.za/eng/process";
const SANDBOX_VALIDATE_URL = "https://sandbox.payfast.co.za/eng/query/validate";

export type PayFastFields = Record<string, string>;

function encode(value: string) {
  return encodeURIComponent(value.trim()).replace(/%20/g, "+");
}

export function payfastSignature(fields: PayFastFields, passphrase: string) {
  const pairs = Object.entries(fields)
    .filter(([key, value]) => key !== "signature" && value !== "")
    .map(([key, value]) => `${key}=${encode(value)}`);
  if (passphrase) pairs.push(`passphrase=${encode(passphrase)}`);
  return createHash("md5").update(pairs.join("&")).digest("hex");
}

export function createPayFastCheckout(fields: PayFastFields) {
  const merchantId = process.env.PAYFAST_SANDBOX_MERCHANT_ID;
  const merchantKey = process.env.PAYFAST_SANDBOX_MERCHANT_KEY;
  const passphrase = process.env.PAYFAST_SANDBOX_PASSPHRASE;
  if (!merchantId || !merchantKey || !passphrase) {
    throw new Error("PAYFAST_SANDBOX_NOT_CONFIGURED");
  }
  const payload: PayFastFields = {
    merchant_id: merchantId,
    merchant_key: merchantKey,
    ...fields,
  };
  payload.signature = payfastSignature(payload, passphrase);
  return { action: SANDBOX_PROCESS_URL, fields: payload };
}

export async function validatePayFastITN(fields: PayFastFields) {
  const passphrase = process.env.PAYFAST_SANDBOX_PASSPHRASE;
  if (!passphrase) throw new Error("PAYFAST_SANDBOX_NOT_CONFIGURED");
  const supplied = fields.signature ?? "";
  const expected = payfastSignature(fields, passphrase);
  if (!supplied || supplied !== expected) return false;

  const validationFields = { ...fields };
  delete validationFields.signature;
  const body = new URLSearchParams(validationFields);
  const response = await fetch(SANDBOX_VALIDATE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });
  if (!response.ok) return false;
  return (await response.text()).trim() === "VALID";
}


const PAYFAST_SANDBOX_IP_RANGES = [
  ["197.97.145.144", 28],
  ["41.74.179.192", 27],
  ["102.216.36.0", 28],
  ["102.216.36.128", 28],
  ["144.126.193.139", 32],
] as const;

function ipv4ToNumber(address: string): number | null {
  const octets = address.split(".").map(Number);
  if (octets.length !== 4 || octets.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return null;
  return (((octets[0] << 24) >>> 0) + (octets[1] << 16) + (octets[2] << 8) + octets[3]) >>> 0;
}

export function isPayFastSandboxIp(address: string) {
  const ip = ipv4ToNumber(address.trim());
  if (ip === null) return false;
  return PAYFAST_SANDBOX_IP_RANGES.some(([network, prefix]) => {
    const base = ipv4ToNumber(network);
    if (base === null) return false;
    const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    return ((ip & mask) >>> 0) === ((base & mask) >>> 0);
  });
}

function payfastApiSignature(values: Record<string, string>, passphrase: string) {
  const sorted = Object.entries({ ...values, passphrase }).sort(([a], [b]) => a.localeCompare(b));
  const parameterString = sorted
    .filter(([, value]) => value !== "")
    .map(([key, value]) => `${key}=${encode(value)}`)
    .join("&");
  return createHash("md5").update(parameterString).digest("hex");
}

/** Cancel the PayFast Sandbox subscription at the provider, not only locally. */
export async function cancelPayFastSandboxSubscription(token: string) {
  const merchantId = process.env.PAYFAST_SANDBOX_MERCHANT_ID;
  const passphrase = process.env.PAYFAST_SANDBOX_PASSPHRASE;
  if (!merchantId || !passphrase) throw new Error("PAYFAST_SANDBOX_NOT_CONFIGURED");

  const timestamp = new Date().toISOString();
  const signature = payfastApiSignature({
    "merchant-id": merchantId,
    timestamp,
    version: "v1",
  }, passphrase);
  const response = await fetch(`https://api.payfast.co.za/subscriptions/${encodeURIComponent(token)}/cancel?testing=true`, {
    method: "PUT",
    headers: {
      "merchant-id": merchantId,
      version: "v1",
      timestamp,
      signature,
      Accept: "application/json",
    },
    cache: "no-store",
  });
  const result = await response.json().catch(() => null) as { status?: string; data?: { response?: boolean; message?: string } } | null;
  if (!response.ok || result?.status !== "success" || result?.data?.response !== true) {
    throw new Error(result?.data?.message || "PAYFAST_SUBSCRIPTION_CANCELLATION_FAILED");
  }
  return true;
}
