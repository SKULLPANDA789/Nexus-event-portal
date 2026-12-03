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
  utr_number: string;
};

function validInput(value: unknown): value is RegistrationInput {
  if (!value || typeof value !== "object") return false;
  const input = value as Record<string, unknown>;
  return ["fullName", "usn", "email", "phone", "utr_number"].every(
    (key) => typeof input[key] === "string" && input[key].trim().length > 0,
  ) &&
    (input.department === undefined || typeof input.department === "string") &&
    (input.semester === undefined || typeof input.semester === "string");
}

export async function POST(request: Request) {
  try {
    const input: unknown = await request.json();
    if (!validInput(input)) {
      return NextResponse.json({ error: "Please provide your name, USN, email, phone, and UTR." }, { status: 400 });
    }

    const fullName = input.fullName.trim();
    const usn = input.usn.trim().toUpperCase();
    const email = input.email.trim();
    const phone = input.phone.trim();
    const utrNumber = input.utr_number.trim().replace(/\s/g, "");
    if (
      fullName.length > 120 || usn.length > 40 || email.length > 254 ||
      (input.department?.length ?? 0) > 80 || (input.semester?.length ?? 0) > 20 ||
      !/^\d{10}$/.test(phone) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !/^\d{12}$/.test(utrNumber) || /^(\d)\1{11}$/.test(utrNumber)
    ) {
      return NextResponse.json({ error: "Enter a valid 12-digit numeric UTR that is not a repeated-digit number." }, { status: 400 });
    }

    const supabase = createAdminClient();
    const [{ data: event, error: eventError }, { count, error: countError }, { data: existingUtr, error: utrError }, { data: existingUsn, error: usnError }, { data: existingEmail, error: emailError }] =
      await Promise.all([
        supabase.from("active_event").select("*").eq("id", 1).single(),
        supabase.from("registrations").select("id", { count: "exact", head: true }).eq("payment_status", "PAID"),
        supabase.from("registrations").select("id").eq("utr_number", utrNumber).limit(1),
        supabase.from("registrations").select("id").ilike("usn", usn).eq("payment_status", "PAID").limit(1),
        supabase.from("registrations").select("id").ilike("email", email).eq("payment_status", "PAID").limit(1),
      ]);
    if (eventError) throw eventError;
    if (countError) throw countError;
    if (utrError) throw utrError;
    if (usnError) throw usnError;
    if (emailError) throw emailError;
    const seatsRemaining = event.max_capacity - (count ?? 0);
    if (seatsRemaining <= 0) {
      return NextResponse.json({ error: "Registrations are full for this event" }, { status: 409 });
    }
    if (!event.is_registration_open) {
      return NextResponse.json({ error: "Registrations are closed for this event." }, { status: 403 });
    }
    if (event.ticket_price_inr <= 0) {
      return NextResponse.json({ error: "This event does not require UPI payment." }, { status: 409 });
    }
    if (existingUtr?.length) {
      return NextResponse.json({ error: "This UTR / transaction number has already been used for another registration." }, { status: 409 });
    }
    if (existingUsn?.length || existingEmail?.length) {
      return NextResponse.json({ error: "You are already registered! Use \"Retrieve Ticket\" in the top bar to download your pass." }, { status: 409 });
    }

    const registrationId = randomUUID();
    const qrToken = generateSignedQrToken(registrationId, usn);
    const { data: registration, error: insertError } = await supabase
      .from("registrations")
      .insert({
        id: registrationId,
        full_name: fullName,
        usn,
        email,
        phone,
        department: input.department?.trim() || null,
        semester: input.semester?.trim() || null,
        amount_paid_inr: event.ticket_price_inr,
        razorpay_order_id: null,
        utr_number: utrNumber,
        payment_status: "PAID",
        qr_token: qrToken,
      })
      .select("*")
      .single();
    if (insertError) {
      if (insertError.code === "23505") {
        return NextResponse.json({ error: "This UTR / transaction number has already been used for another registration." }, { status: 409 });
      }
      if (insertError.code === "P0001" && insertError.message === "Registrations are full for this event") {
        return NextResponse.json({ error: insertError.message }, { status: 409 });
      }
      throw insertError;
    }
    return NextResponse.json({ success: true, registration, qrToken, event });
  } catch (error) {
    console.error("POST /api/register-upi failed:", error);
    return NextResponse.json({ error: "Unable to complete UPI registration. Please try again." }, { status: 500 });
  }
}
