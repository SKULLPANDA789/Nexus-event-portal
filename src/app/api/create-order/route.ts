import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { generateSignedQrToken } from "@/lib/qr";
import { getRazorpay } from "@/lib/razorpay";
import { createAdminClient } from "@/lib/supabase/admin";

type RegistrationInput = {
  fullName: string;
  usn: string;
  email: string;
  phone: string;
  department?: string;
  semester?: string;
};

function validInput(value: unknown): value is RegistrationInput {
  if (!value || typeof value !== "object") return false;
  const input = value as Record<string, unknown>;
  return ["fullName", "usn", "email", "phone"].every(
    (key) => typeof input[key] === "string" && input[key].trim().length > 0,
  ) &&
    (input.department === undefined || typeof input.department === "string") &&
    (input.semester === undefined || typeof input.semester === "string");
}

export async function POST(request: Request) {
  try {
    const input: unknown = await request.json();
    if (!validInput(input)) {
      return NextResponse.json({ error: "Please provide your name, USN, email, and phone." }, { status: 400 });
    }
    const fullName = input.fullName.trim();
    const usn = input.usn.trim();
    const email = input.email.trim();
    const phone = input.phone.trim();
    if (
      fullName.length > 120 ||
      usn.length > 40 ||
      email.length > 254 ||
      phone.length > 30 ||
      (input.department?.length ?? 0) > 80 ||
      (input.semester?.length ?? 0) > 20 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json({ error: "Please check your registration details." }, { status: 400 });
    }

    const supabase = createAdminClient();
    const [{ data: event, error: eventError }, { count, error: countError }, { data: existing, error: existingError }] =
      await Promise.all([
        supabase.from("active_event").select("*").eq("id", 1).single(),
        supabase.from("registrations").select("id", { count: "exact", head: true }).eq("payment_status", "PAID"),
        supabase
          .from("registrations")
          .select("id")
          .ilike("usn", usn)
          .eq("payment_status", "PAID")
          .limit(1),
      ]);
    if (eventError) throw eventError;
    if (countError) throw countError;
    if (existingError) throw existingError;
    if (existing?.length) {
      return NextResponse.json(
        { error: "This USN is already registered. Use 'Retrieve Ticket' at the top to view your QR pass." },
        { status: 409 },
      );
    }
    if (!event.is_registration_open) {
      return NextResponse.json({ error: "Registrations are closed for this event." }, { status: 409 });
    }
    if ((count ?? 0) >= event.max_capacity) {
      return NextResponse.json({ error: "This event is sold out." }, { status: 409 });
    }

    if (event.ticket_price_inr === 0) {
      const registrationId = randomUUID();
      const qrToken = generateSignedQrToken(registrationId, usn);
      const { data: registration, error } = await supabase
        .from("registrations")
        .insert({
          id: registrationId,
          full_name: fullName,
          usn,
          email,
          phone,
          department: input.department?.trim() || null,
          semester: input.semester?.trim() || null,
          amount_paid_inr: 0,
          razorpay_order_id: `free-${registrationId}`,
          payment_status: "PAID",
          qr_token: qrToken,
        })
        .select("*")
        .single();
      if (error) throw error;
      return NextResponse.json({ free: true, registrationId, registration });
    }

    const razorpay = getRazorpay();
    const order = await razorpay.orders.create({
      amount: event.ticket_price_inr * 100,
      currency: "INR",
      receipt: `nexus-${crypto.randomUUID()}`,
      notes: { usn: usn.toUpperCase(), email },
    });
    const { data: registration, error: insertError } = await supabase
      .from("registrations")
      .insert({
        full_name: fullName,
        usn,
        email,
        phone,
        department: input.department?.trim() || null,
        semester: input.semester?.trim() || null,
        amount_paid_inr: event.ticket_price_inr,
        razorpay_order_id: order.id,
        payment_status: "PENDING",
      })
      .select("id")
      .single();
    if (insertError) {
      throw insertError;
    }

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      registrationId: registration.id,
      eventTitle: event.title,
    });
  } catch (error) {
    console.error("POST /api/create-order failed:", error);
    return NextResponse.json({ error: "Unable to start checkout. Please try again." }, { status: 500 });
  }
}
