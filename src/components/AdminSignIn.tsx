"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, LoaderCircle } from "lucide-react";
import NexusBrand from "@/components/NexusBrand";
import { createClient } from "@/lib/supabase/client";

export default function AdminSignIn() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) throw signInError;
      router.replace("/admin");
      router.refresh();
    } catch (cause) {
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
          <label>Email address<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu" /></label>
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
