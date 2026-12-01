"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, LogOut } from "lucide-react";
import AdminSignIn from "@/components/AdminSignIn";
import NexusBrand from "@/components/NexusBrand";
import ScannerClient from "@/components/ScannerClient";
import { createClient } from "@/lib/supabase/client";

export default function AdminScanAccess() {
  const [adminEmail, setAdminEmail] = useState("");
  const [checking, setChecking] = useState(true);
  const [accessError, setAccessError] = useState("");

  useEffect(() => {
    let active = true;
    async function checkSession() {
      if (sessionStorage.getItem("nexus-admin-authenticated") !== "true") {
        setChecking(false);
        return;
      }
      try {
        const response = await fetch("/api/admin/session", { cache: "no-store" });
        const result = await response.json() as { admin?: { email: string }; error?: string };
        if (response.ok && result.admin?.email) {
          if (active) setAdminEmail(result.admin.email);
        } else {
          sessionStorage.removeItem("nexus-admin-authenticated");
          await createClient().auth.signOut({ scope: "local" });
          if (active) setAccessError(result.error || "Your admin session is no longer valid. Sign in again.");
        }
      } catch (error) {
        sessionStorage.removeItem("nexus-admin-authenticated");
        if (active) {
          setAccessError(error instanceof Error
            ? `Unable to verify admin access: ${error.message}`
            : "Unable to verify admin access. Sign in again.");
        }
      } finally {
        if (active) setChecking(false);
      }
    }
    void checkSession();
    return () => {
      active = false;
    };
  }, []);

  async function lockAdmin() {
    try {
      await createClient().auth.signOut({ scope: "local" });
    } catch (error) {
      console.error("Could not sign out admin:", error);
    } finally {
      sessionStorage.removeItem("nexus-admin-authenticated");
      setAdminEmail("");
    }
  }

  if (checking) {
    return <main className="admin-gate"><p className="admin-access-check">Checking admin access…</p></main>;
  }
  if (!adminEmail) {
    return (
      <>
        {accessError && <p className="admin-gate-error" role="alert">{accessError}</p>}
        <AdminSignIn onAuthenticated={setAdminEmail} />
      </>
    );
  }

  return (
    <main className="scanner-page">
      <header className="scanner-topbar">
        <Link href="/admin" className="back-link"><ArrowLeft size={16} /> Dashboard</Link>
        <NexusBrand subtitle="ENTRY CONTROL" />
        <div className="scanner-user">
          <span className="scanner-admin">{adminEmail}</span>
          <button className="button button-outline admin-signout" type="button" onClick={() => void lockAdmin()} aria-label="Sign out and lock admin">
            <LogOut size={16} /><span>Lock Admin</span>
          </button>
        </div>
      </header>
      <ScannerClient />
    </main>
  );
}
