"use client";

import { FormEvent, useState } from "react";
import { ArrowRight, KeyRound, LoaderCircle } from "lucide-react";
import NexusBrand from "@/components/NexusBrand";
import { createClient } from "@/lib/supabase/client";

type Props = {
  onAuthenticated: (email: string) => void | Promise<void>;
};

export default function AdminSignIn({ onAuthenticated }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const supabase = createClient();
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) throw signInError;

      const response = await fetch("/api/admin/session", { cache: "no-store" });
      const result = await response.json() as { admin?: { email: string }; error?: string };
      if (!response.ok || !result.admin?.email) {
        await supabase.auth.signOut({ scope: "local" });
        if (response.status === 401) {
          throw new Error("Access Denied: Unauthorized admin account.");
        }
        throw new Error(result.error || "Unable to verify admin access.");
      }

      sessionStorage.setItem("nexus-admin-authenticated", "true");
      await onAuthenticated(result.admin.email);
    } catch (cause) {
      sessionStorage.removeItem("nexus-admin-authenticated");
      await supabase.auth.signOut({ scope: "local" });
      setError(cause instanceof Error ? cause.message : "Could not sign in.");
      setLoading(false);
    }
  }

  return (
    <main className="admin-gate">
      <header className="admin-gate-header">
        <NexusBrand subtitle="EVENT OPERATIONS" />
        <span className="admin-gate-status"><i /> SECURE ADMIN ACCESS</span>
      </header>
      <section className="admin-signin-card">
        <span className="admin-signin-icon"><KeyRound size={20} /></span>
        <span className="eyebrow">NEXUS / ADMINISTRATORS</span>
        <h1>Good to have<br />you back.</h1>
        <p>Sign in with an authorized club account to manage your event.</p>
        <form className="admin-signin-form" onSubmit={signIn}>
          <label>Email address<input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu" /></label>
          <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" /></label>
          {error && <p className="admin-signin-error" role="alert">{error}</p>}
          <button className="admin-gradient-button" type="submit" disabled={loading}>
            {loading ? <><LoaderCircle className="spin" size={17} /> Verifying access…</> : <>Continue to dashboard <ArrowRight size={17} /></>}
          </button>
        </form>
        <div className="admin-signin-foot"><span>ACCESS IS RESTRICTED TO APPROVED NEXUS ADMINS</span><i /></div>
      </section>
      <footer className="admin-gate-footer"><span>© {new Date().getFullYear()} NEXUS</span><span>TURNING IDEAS INTO EXPERIENCES</span></footer>
    </main>
  );
}
