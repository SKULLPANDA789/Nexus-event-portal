"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, CircleDollarSign, DoorOpen, LockKeyhole, LogOut, UserRoundCheck, Users } from "lucide-react";
import AdminEventEditor from "@/components/AdminEventEditor";
import AdminSignIn from "@/components/AdminSignIn";
import NexusBrand from "@/components/NexusBrand";
import RegistrationsTable from "@/components/RegistrationsTable";
import { createClient } from "@/lib/supabase/client";
import type { ActiveEvent, Registration } from "@/lib/types";

type DashboardData = {
  admin: { email: string };
  event: ActiveEvent;
  registrations: Registration[];
};

export default function AdminDashboardClient() {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [gateError, setGateError] = useState("");

  useEffect(() => {
    function lockOnHistoryNavigation() {
      sessionStorage.removeItem("nexus-admin-authenticated");
      setDashboard(null);
      void createClient().auth.signOut({ scope: "local" }).catch((error: unknown) => {
        console.error("Could not clear the admin session:", error);
      });
    }
    function lockOnPageRestore(event: PageTransitionEvent) {
      if (event.persisted) lockOnHistoryNavigation();
    }
    window.addEventListener("popstate", lockOnHistoryNavigation);
    window.addEventListener("pageshow", lockOnPageRestore);
    return () => {
      window.removeEventListener("popstate", lockOnHistoryNavigation);
      window.removeEventListener("pageshow", lockOnPageRestore);
    };
  }, []);

  async function loadDashboard() {
    setGateError("");
    const response = await fetch("/api/admin/dashboard", { cache: "no-store" });
    const result = await response.json() as DashboardData & { error?: string };
    if (!response.ok) throw new Error(result.error || "Unable to load admin dashboard.");
    setDashboard(result);
  }

  async function lockAdmin() {
    setGateError("");
    try {
      const { error } = await createClient().auth.signOut({ scope: "local" });
      sessionStorage.removeItem("nexus-admin-authenticated");
      setDashboard(null);
      if (error) setGateError("The admin panel is locked, but sign-out could not be confirmed. Refresh and retry.");
    } catch (cause) {
      sessionStorage.removeItem("nexus-admin-authenticated");
      setDashboard(null);
      setGateError(cause instanceof Error ? cause.message : "Sign-out could not be completed.");
    }
  }

  if (!dashboard) {
    return (
      <>
        {gateError && <p className="admin-gate-error" role="alert">{gateError}</p>}
        <AdminSignIn onAuthenticated={loadDashboard} />
      </>
    );
  }

  const { admin, event, registrations } = dashboard;
  const paid = registrations.filter((registration) => registration.payment_status === "PAID");
  const checkedIn = paid.filter((registration) => registration.checked_in).length;
  const revenue = paid.reduce((total, registration) => total + registration.amount_paid_inr, 0);
  const revoked = registrations.filter((registration) => registration.payment_status === "REVOKED").length;
  const seatsLeft = Math.max(event.max_capacity - paid.length, 0);

  return (
    <main className="admin-page">
      <header className="admin-topbar">
        <NexusBrand subtitle="EVENT OPERATIONS" />
        <div className="admin-user">
          <span>{admin.email}</span>
          <Link href="/admin/scan" className="button button-lime"><DoorOpen size={16} /><span>Open QR scanner</span></Link>
          <button className="button button-outline admin-signout" type="button" onClick={() => void lockAdmin()} aria-label="Sign out and lock admin">
            <LogOut size={16} /><span>Sign Out / Lock Admin</span>
          </button>
        </div>
      </header>
      <div className="admin-content">
        <div className="admin-welcome"><div><span className="eyebrow">ADMIN / OVERVIEW</span><h1>Good work starts here.</h1><p>Manage your event and keep track of every attendee.</p></div><span className="event-open-badge"><span /> {event.is_registration_open ? "REGISTRATION OPEN" : "REGISTRATION CLOSED"}</span></div>
        <section className="metrics-grid">
          <article className="metric-card"><span className="metric-icon lime"><Users size={19} /></span><small>CONFIRMED REGISTRATIONS</small><strong>{paid.length}<i> / {event.max_capacity}</i></strong><span>{seatsLeft} seats remaining</span></article>
          <article className="metric-card"><span className="metric-icon lavender"><CircleDollarSign size={19} /></span><small>REVENUE GENERATED</small><strong>₹{revenue.toLocaleString("en-IN")}</strong><span>{paid.length} valid paid tickets · {revoked} revoked</span></article>
          <article className="metric-card"><span className="metric-icon blue"><UserRoundCheck size={19} /></span><small>CHECKED IN</small><strong>{checkedIn}<i> / {paid.length}</i></strong><span>Attendees at the door</span></article>
          <article className="metric-card metric-link-card"><span className="metric-icon orange"><DoorOpen size={19} /></span><small>EVENT DAY TOOLS</small><strong>Entry scanner</strong><Link href="/admin/scan">Launch scanner <ArrowUpRight size={14} /></Link></article>
        </section>
        <div className="admin-section-heading"><span className="eyebrow">EVENT MANAGEMENT</span><span>Changes update your public event page</span></div>
        <AdminEventEditor initialEvent={event} />
        <RegistrationsTable registrations={registrations} />
      </div>
    </main>
  );
}
