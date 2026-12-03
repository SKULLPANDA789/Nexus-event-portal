import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { verifyAdminUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { ActiveEvent } from "@/lib/types";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("active_event")
      .select("*")
      .eq("id", 1)
      .single();
    if (error) throw error;
    return NextResponse.json({ event: data });
  } catch (error) {
    console.error("GET /api/event failed:", error);
    return NextResponse.json({ error: "Unable to load event details." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const admin = await verifyAdminUser();
  if (!admin) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  try {
    const input = (await request.json()) as Partial<ActiveEvent>;
    const fields = [
      "title",
      "subtitle",
      "description",
      "event_date",
      "venue",
      "ticket_price_inr",
      "max_capacity",
      "poster_url",
      "whatsapp_group_url",
      "is_registration_open",
    ] as const;
    const updates: Partial<ActiveEvent> = {};
    for (const field of fields) {
      if (field in input) {
        (updates as Record<string, unknown>)[field] = input[field];
      }
    }

    if (typeof updates.whatsapp_group_url === "string") {
      updates.whatsapp_group_url = updates.whatsapp_group_url.trim() || null;
    }
    const whatsappGroupUrlValid = updates.whatsapp_group_url === undefined ||
      updates.whatsapp_group_url === null ||
      (typeof updates.whatsapp_group_url === "string" && (() => {
        try {
          const url = new URL(updates.whatsapp_group_url);
          return url.protocol === "https:" && url.hostname === "chat.whatsapp.com" && url.pathname.length > 1;
        } catch {
          return false;
        }
      })());
    if (
      typeof updates.title !== "string" ||
      typeof updates.description !== "string" ||
      typeof updates.event_date !== "string" ||
      typeof updates.venue !== "string" ||
      typeof updates.ticket_price_inr !== "number" ||
      !Number.isInteger(updates.ticket_price_inr) ||
      updates.ticket_price_inr < 0 ||
      typeof updates.max_capacity !== "number" ||
      !Number.isInteger(updates.max_capacity) ||
      updates.max_capacity < 1 ||
      typeof updates.is_registration_open !== "boolean" ||
      (updates.subtitle !== null && typeof updates.subtitle !== "string") ||
      (updates.poster_url !== null && typeof updates.poster_url !== "string") ||
      !whatsappGroupUrlValid ||
      Number.isNaN(Date.parse(updates.event_date))
    ) {
      return NextResponse.json({ error: "Event details are invalid." }, { status: 400 });
    }

    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("active_event")
      .update({ ...updates, updated_at: new Date().toISOString(), updated_by: admin.email })
      .eq("id", 1)
      .select()
      .single();
    if (error) throw error;
    revalidatePath("/");
    return NextResponse.json({ event: data });
  } catch (error) {
    console.error("PUT /api/event failed:", error);
    return NextResponse.json({ error: "Unable to save event details." }, { status: 500 });
  }
}
