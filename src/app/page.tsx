import { Instagram } from "lucide-react";
import EventHero from "@/components/EventHero";
import NexusBrand from "@/components/NexusBrand";
import RegistrationForm from "@/components/RegistrationForm";
import TicketLookupModalButton from "@/components/TicketLookupModalButton";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActiveEvent } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabase = createAdminClient();
  const [{ data: event, error: eventError }, { count, error: countError }] = await Promise.all([
    supabase.from("active_event").select("*").eq("id", 1).single(),
    supabase.from("registrations").select("id", { count: "exact", head: true }).eq("payment_status", "PAID"),
  ]);
  if (eventError) throw new Error(`Could not load active event: ${eventError.message}`);
  if (countError) throw new Error(`Could not load registration count: ${countError.message}`);
  const activeEvent = event as ActiveEvent;
  const seatsLeft = Math.max(activeEvent.max_capacity - (count ?? 0), 0);
  const registrationsFull = seatsLeft === 0;
  const disabledReason = !activeEvent.is_registration_open ? "closed" : registrationsFull ? "sold-out" : undefined;

  return (
    <main className="home-page">
      <nav className="site-nav">
        <NexusBrand subtitle="TURNING IDEAS INTO EXPERIENCES" />
        <div className="nav-actions">
          <TicketLookupModalButton eventTitle={activeEvent.title} />
        </div>
      </nav>
      <div className="home-layout">
        <div className="home-content">
          <EventHero event={activeEvent} seatsLeft={seatsLeft} />
          <RegistrationForm
            eventTitle={activeEvent.title}
            ticketPrice={activeEvent.ticket_price_inr}
            registrationsFull={registrationsFull}
            whatsappGroupUrl={activeEvent.whatsapp_group_url}
            disabledReason={disabledReason}
          />
        </div>
      </div>
      <footer className="site-footer">
        <span>© {new Date().getFullYear()} {activeEvent.club_name} · TURNING IDEAS INTO EXPERIENCES</span>
        <span className="footer-social"><Instagram size={14} /> CAMPUS · COMMUNITY · CREATIVITY</span>
      </footer>
    </main>
  );
}
