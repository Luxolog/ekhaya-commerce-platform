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
