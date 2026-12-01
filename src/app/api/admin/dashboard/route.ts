import { NextResponse } from "next/server";
import { verifyAdminUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const admin = await verifyAdminUser();
  if (!admin) {
    return NextResponse.json(
      { error: "Unauthorized." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const supabase = createAdminClient();
    const [{ data: event, error: eventError }, { data: registrations, error: registrationsError }] = await Promise.all([
      supabase.from("active_event").select("*").eq("id", 1).single(),
      supabase.from("registrations").select("*").order("created_at", { ascending: false }),
    ]);
    if (eventError) throw eventError;
    if (registrationsError) throw registrationsError;
    return NextResponse.json(
      { admin, event, registrations },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("GET /api/admin/dashboard failed:", error);
    return NextResponse.json(
      { error: "Unable to load admin dashboard." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
