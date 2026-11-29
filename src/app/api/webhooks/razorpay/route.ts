import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { generateSignedQrToken } from "@/lib/qr";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!signature || !secret) {
    return NextResponse.json({ error: "Webhook signature configuration is missing." }, { status: 400 });
  }

  const expected = createHmac("sha256", secret).update(rawBody).digest();
  const received = Buffer.from(signature, "hex");
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  try {
    const event = JSON.parse(rawBody) as {
      event?: string;
      payload?: { payment?: { entity?: { order_id?: string; id?: string } } };
    };
    if (event.event !== "payment.captured") return NextResponse.json({ received: true });

    const orderId = event.payload?.payment?.entity?.order_id;
    const paymentId = event.payload?.payment?.entity?.id;
    if (!orderId || !paymentId) {
      return NextResponse.json({ error: "Webhook payment details are incomplete." }, { status: 400 });
    }
    const supabase = createAdminClient();
    const { data: registration, error: lookupError } = await supabase
      .from("registrations")
      .select("id, usn, payment_status")
      .eq("razorpay_order_id", orderId)
      .single();
    if (lookupError) throw lookupError;
    if (registration.payment_status === "PAID") return NextResponse.json({ received: true });

    const qrToken = generateSignedQrToken(registration.id, registration.usn);
    const { error } = await supabase
      .from("registrations")
      .update({ payment_status: "PAID", razorpay_payment_id: paymentId, qr_token: qrToken })
      .eq("id", registration.id)
      .eq("payment_status", "PENDING");
    if (error) throw error;
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("POST /api/webhooks/razorpay failed:", error);
    return NextResponse.json({ error: "Unable to process payment webhook." }, { status: 500 });
  }
}
