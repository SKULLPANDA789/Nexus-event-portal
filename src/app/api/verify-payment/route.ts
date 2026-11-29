import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { generateSignedQrToken } from "@/lib/qr";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Registration } from "@/lib/types";

type PaymentInput = {
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
};

export async function POST(request: Request) {
  try {
    const input = (await request.json()) as PaymentInput;
    const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = input;
    if (!orderId || !paymentId || !signature) {
      return NextResponse.json({ error: "Payment confirmation is incomplete." }, { status: 400 });
    }
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) throw new Error("RAZORPAY_KEY_SECRET is not configured.");
    const expected = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest();
    let received: Buffer;
    try {
      received = Buffer.from(signature, "hex");
    } catch {
      return NextResponse.json({ error: "Payment signature is invalid." }, { status: 400 });
    }
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
      return NextResponse.json({ error: "Payment signature is invalid." }, { status: 400 });
    }

    const supabase = createAdminClient();
    const { data: registration, error: lookupError } = await supabase
      .from("registrations")
      .select("*")
      .eq("razorpay_order_id", orderId)
      .single();
    if (lookupError) throw lookupError;
    if (registration.payment_status === "PAID" && registration.qr_token) {
      return NextResponse.json({ registration });
    }

    const qrToken = generateSignedQrToken(registration.id, registration.usn);
    const { data, error } = await supabase
      .from("registrations")
      .update({ payment_status: "PAID", razorpay_payment_id: paymentId, qr_token: qrToken })
      .eq("id", registration.id)
      .eq("payment_status", "PENDING")
      .select()
      .single();
    if (error) throw error;
    return NextResponse.json({ registration: data as Registration });
  } catch (error) {
    console.error("POST /api/verify-payment failed:", error);
    return NextResponse.json({ error: "Unable to verify payment. Contact the event team if money was deducted." }, { status: 500 });
  }
}
