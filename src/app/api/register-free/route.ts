import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { generateSignedQrToken } from "@/lib/qr";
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
    const usn = input.usn.trim().toUpperCase();
    const email = input.email.trim();
    const phone = input.phone.trim();
    if (
      fullName.length > 120 || usn.length > 40 || email.length > 254 ||
      (input.department?.length ?? 0) > 80 || (input.semester?.length ?? 0) > 20 ||
      !/^\d{10}$/.test(phone) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json({ error: "Please check your registration details." }, { status: 400 });
    }

    const supabase = createAdminClient();
    const [{ data: event, error: eventError }, { count, error: countError }, { data: existingUsn, error: usnError }, { data: existingEmail, error: emailError }] =
      await Promise.all([
        supabase.from("active_event").select("*").eq("id", 1).single(),
        supabase.from("registrations").select("id", { count: "exact", head: true }).eq("payment_status", "PAID"),
        supabase.from("registrations").select("id").ilike("usn", usn).eq("payment_status", "PAID").limit(1),
        supabase.from("registrations").select("id").ilike("email", email).eq("payment_status", "PAID").limit(1),
      ]);
    if (eventError) throw eventError;
    if (countError) throw countError;
    if (usnError) throw usnError;
    if (emailError) throw emailError;
    if ((count ?? 0) >= event.max_capacity) {
      return NextResponse.json({ error: "Registrations are full for this event" }, { status: 409 });
    }
    if (!event.is_registration_open) {
      return NextResponse.json({ error: "Registrations are closed for this event." }, { status: 409 });
    }
    if (event.ticket_price_inr !== 0) {
      return NextResponse.json({ error: "Paid registrations must use the UPI payment flow." }, { status: 409 });
    }
    if (existingUsn?.length || existingEmail?.length) {
      return NextResponse.json({ error: "This USN or email is already registered. Use 'Retrieve Ticket' in the top bar to view your QR pass." }, { status: 409 });
    }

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
        razorpay_order_id: null,
        utr_number: null,
        payment_status: "PAID",
        qr_token: qrToken,
      })
      .select("*")
      .single();
    if (error) {
      if (error.code === "23505") {
        return NextResponse.json({ error: "This USN or email is already registered. Use 'Retrieve Ticket' in the top bar to view your QR pass." }, { status: 409 });
      }
      if (error.code === "P0001" && error.message === "Registrations are full for this event") {
        return NextResponse.json({ error: error.message }, { status: 409 });
      }
      throw error;
    }
    return NextResponse.json({ free: true, registrationId, registration, event });
  } catch (error) {
    console.error("POST /api/register-free failed:", error);
    return NextResponse.json({ error: "Unable to complete registration. Please try again." }, { status: 500 });
  }
}
