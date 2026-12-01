import { NextResponse } from "next/server";
import { verifyAdminUser } from "@/lib/auth";
import { verifyQrSignature } from "@/lib/qr";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const admin = await verifyAdminUser();
  if (!admin) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  try {
    const input: unknown = await request.json();
    const qrToken = input && typeof input === "object" &&
      typeof (input as Record<string, unknown>).qrToken === "string"
      ? (input as { qrToken: string }).qrToken.trim()
      : "";
    if (!qrToken) return NextResponse.json({ status: "INVALID", message: "INVALID / TAMPERED TICKET" }, { status: 400 });
    const parsed = /^NXS\.([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\./i.exec(qrToken);
    if (!parsed) return NextResponse.json({ status: "FORGED", message: "INVALID / TAMPERED TICKET" });

    const supabase = createAdminClient();
    const { data: registration, error: lookupError } = await supabase
      .from("registrations")
      .select("*")
      .eq("id", parsed[1])
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (!registration || !verifyQrSignature(qrToken, registration.usn).valid) {
      return NextResponse.json({ status: "FORGED", message: "INVALID / TAMPERED TICKET" });
    }
    if (registration.payment_status === "REVOKED") {
      return NextResponse.json({ status: "REVOKED", message: "TICKET REVOKED — INVALID PAYMENT", registration });
    }
    if (registration.payment_status !== "PAID") return NextResponse.json({ status: "UNPAID" });
    if (registration.checked_in) {
      return NextResponse.json({
        status: "ALREADY_USED",
        registration,
        checkedInAt: registration.checked_in_at,
      });
    }

    const { data: checkedIn, error: updateError } = await supabase
      .from("registrations")
      .update({
        checked_in: true,
        checked_in_at: new Date().toISOString(),
        checked_in_by: admin.email,
      })
      .eq("id", registration.id)
      .eq("checked_in", false)
      .select()
      .maybeSingle();
    if (updateError) throw updateError;
    if (!checkedIn) {
      const { data: current, error } = await supabase
        .from("registrations")
        .select("*")
        .eq("id", registration.id)
        .single();
      if (error) throw error;
      return NextResponse.json({ status: "ALREADY_USED", registration: current, checkedInAt: current.checked_in_at });
    }
    return NextResponse.json({ status: "VALID", registration: checkedIn });
  } catch (error) {
    console.error("POST /api/verify-ticket failed:", error);
    return NextResponse.json({ error: "Unable to verify ticket." }, { status: 500 });
  }
}
