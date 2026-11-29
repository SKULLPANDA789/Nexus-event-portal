import Link from "next/link";
import { ArrowUpRight, CircleDollarSign, DoorOpen, Users, UserRoundCheck } from "lucide-react";
import AdminEventEditor from "@/components/AdminEventEditor";
import AdminSignIn from "@/components/AdminSignIn";
import NexusBrand from "@/components/NexusBrand";
import RegistrationsTable from "@/components/RegistrationsTable";
import { verifyAdminUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActiveEvent, Registration } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const admin = await verifyAdminUser();
  if (!admin) return <AdminSignIn />;

  const supabase = createAdminClient();
  const [{ data: event, error: eventError }, { data: registrations, error: registrationsError }] = await Promise.all([
    supabase.from("active_event").select("*").eq("id", 1).single(),
    supabase.from("registrations").select("*").order("created_at", { ascending: false }),
  ]);
  if (eventError) throw new Error(`Could not load active event: ${eventError.message}`);
  if (registrationsError) throw new Error(`Could not load registrations: ${registrationsError.message}`);
  const typedEvent = event as ActiveEvent;
  const typedRegistrations = (registrations || []) as Registration[];
  const paid = typedRegistrations.filter((registration) => registration.payment_status === "PAID");
  const checkedIn = paid.filter((registration) => registration.checked_in).length;
  const revenue = paid.reduce((total, registration) => total + registration.amount_paid_inr, 0);
  const seatsLeft = Math.max(typedEvent.max_capacity - paid.length, 0);

  return (
    <main className="admin-page">
      <header className="admin-topbar">
        <NexusBrand subtitle="EVENT OPERATIONS" />
        <div className="admin-user"><span>{admin.email}</span><Link href="/admin/scan" className="button button-lime"><DoorOpen size={16} /> Open QR scanner</Link></div>
      </header>
      <div className="admin-content">
        <div className="admin-welcome"><div><span className="eyebrow">ADMIN / OVERVIEW</span><h1>Good work starts here.</h1><p>Manage your event and keep track of every attendee.</p></div><span className="event-open-badge"><span /> {typedEvent.is_registration_open ? "REGISTRATION OPEN" : "REGISTRATION CLOSED"}</span></div>
        <section className="metrics-grid">
          <article className="metric-card"><span className="metric-icon lime"><Users size={19} /></span><small>CONFIRMED REGISTRATIONS</small><strong>{paid.length}<i> / {typedEvent.max_capacity}</i></strong><span>{seatsLeft} seats remaining</span></article>
          <article className="metric-card"><span className="metric-icon lavender"><CircleDollarSign size={19} /></span><small>TOTAL REVENUE</small><strong>₹{revenue.toLocaleString("en-IN")}</strong><span>From paid registrations</span></article>
          <article className="metric-card"><span className="metric-icon blue"><UserRoundCheck size={19} /></span><small>CHECKED IN</small><strong>{checkedIn}<i> / {paid.length}</i></strong><span>Attendees at the door</span></article>
          <article className="metric-card metric-link-card"><span className="metric-icon orange"><DoorOpen size={19} /></span><small>EVENT DAY TOOLS</small><strong>Entry scanner</strong><Link href="/admin/scan">Launch scanner <ArrowUpRight size={14} /></Link></article>
        </section>
        <div className="admin-section-heading"><span className="eyebrow">EVENT MANAGEMENT</span><span>Changes update your public event page</span></div>
        <AdminEventEditor initialEvent={typedEvent} />
        <RegistrationsTable registrations={typedRegistrations} />
      </div>
    </main>
  );
}
