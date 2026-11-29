import { createHmac, timingSafeEqual } from "node:crypto";

function signingSecret(): string {
  const secret = process.env.QR_SIGNING_SECRET;
  if (!secret) throw new Error("QR_SIGNING_SECRET is not configured.");
  return secret;
}

export function generateSignedQrToken(registrationId: string, usn: string): string {
  const signature = createHmac("sha256", signingSecret())
    .update(`${registrationId}:${usn.toUpperCase()}`)
    .digest("hex")
    .slice(0, 24);
  return `NXS.${registrationId}.${signature}`;
}

export function verifyQrSignature(
  token: string,
  usn: string,
): { valid: boolean; registrationId?: string } {
  const match = /^NXS\.([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\.([0-9a-f]{24})$/i.exec(
    token,
  );
  if (!match) return { valid: false };
  const [, registrationId, receivedSignature] = match;
  const expectedSignature = generateSignedQrToken(registrationId, usn).split(".")[2];
  const received = Buffer.from(receivedSignature, "hex");
  const expected = Buffer.from(expectedSignature, "hex");
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return { valid: false };
  }
  return { valid: true, registrationId };
}
