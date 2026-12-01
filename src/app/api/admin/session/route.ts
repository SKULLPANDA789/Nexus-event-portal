import { NextResponse } from "next/server";
import { verifyAdminUser } from "@/lib/auth";

export async function GET() {
  const admin = await verifyAdminUser();
  if (!admin) {
    return NextResponse.json(
      { error: "Unauthorized." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }
  return NextResponse.json({ admin }, { headers: { "Cache-Control": "no-store" } });
}
