import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const input = (await request.json()) as { usn?: string; email?: string };
    const usn = input.usn?.trim();
    const email = input.email?.trim();
    if (!usn || !email || usn.length > 40 || email.length > 254) {
      return NextResponse.json({ error: "Enter the USN and email used for registration." }, { status: 400 });
    }

    const supabase = createAdminClient();
    const [{ data, error }, { data: activeEvent, error: eventError }] = await Promise.all([
      supabase
        .from("registrations")
        .select("id, full_name, usn, department, utr_number, payment_status, qr_token")
        .ilike("usn", usn)
        .ilike("email", email)
        .eq("payment_status", "PAID")
        .not("qr_token", "is", null)
        .limit(1)
        .maybeSingle(),
      supabase.from("active_event").select("whatsapp_group_url").eq("id", 1).single(),
    ]);
    if (error) throw error;
    if (eventError) throw eventError;
    if (!data) return NextResponse.json({ error: "No paid ticket found for those details." }, { status: 404 });
    return NextResponse.json({ registration: data, whatsapp_group_url: activeEvent.whatsapp_group_url });
  } catch (error) {
    console.error("POST /api/ticket/lookup failed:", error);
    return NextResponse.json({ error: "Unable to retrieve your ticket right now." }, { status: 500 });
  }
}
