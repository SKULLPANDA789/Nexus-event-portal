import { NextResponse } from "next/server";
import { verifyAdminUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const admin = await verifyAdminUser();
  if (!admin) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  try {
    const input: unknown = await request.json();
    if (!input || typeof input !== "object" || typeof (input as Record<string, unknown>).registrationId !== "string") {
      return NextResponse.json({ error: "A registration ID is required." }, { status: 400 });
    }

    const registrationId = (input as { registrationId: string }).registrationId;
    const supabase = createAdminClient();
    const { data: registration, error: lookupError } = await supabase
      .from("registrations")
      .select("id, payment_status")
      .eq("id", registrationId)
      .single();
    if (lookupError) {
      if (lookupError.code === "PGRST116") return NextResponse.json({ error: "Registration not found." }, { status: 404 });
      throw lookupError;
    }
    if (registration.payment_status !== "PAID" && registration.payment_status !== "REVOKED") {
      return NextResponse.json({ error: "Only paid registrations can be revoked or restored." }, { status: 409 });
    }

    const nextStatus = registration.payment_status === "PAID" ? "REVOKED" : "PAID";
    const { data: updated, error: updateError } = await supabase
      .from("registrations")
      .update({ payment_status: nextStatus })
      .eq("id", registration.id)
      .eq("payment_status", registration.payment_status)
      .select("id, payment_status")
      .maybeSingle();
    if (updateError?.code === "23505") {
      return NextResponse.json({ error: "Cannot restore this ticket while another paid registration uses the same USN or email." }, { status: 409 });
    }
    if (updateError?.code === "P0001" && updateError.message === "Registrations are full for this event") {
      return NextResponse.json({ error: updateError.message }, { status: 409 });
    }
    if (updateError) throw updateError;
    if (!updated) return NextResponse.json({ error: "Registration status changed. Refresh and try again." }, { status: 409 });
    return NextResponse.json({ registration: updated, updatedBy: admin.email });
  } catch (error) {
    console.error("POST /api/admin/toggle-status failed:", error);
    return NextResponse.json({ error: "Unable to update registration status." }, { status: 500 });
  }
}
