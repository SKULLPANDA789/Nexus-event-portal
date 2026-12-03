"use client";

import { FormEvent, useState } from "react";
import { X } from "lucide-react";
import TicketModal from "@/components/TicketModal";
import type { Registration } from "@/lib/types";

type Props = { onClose: () => void; eventTitle: string };

export default function TicketLookupModal({ onClose, eventTitle }: Props) {
  const [registration, setRegistration] = useState<Registration | null>(null);
  const [whatsappGroupUrl, setWhatsappGroupUrl] = useState<string | null>(null);
  const [usn, setUsn] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/ticket/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usn, email }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Ticket not found.");
      setRegistration(result.registration as Registration);
      setWhatsappGroupUrl(typeof result.whatsapp_group_url === "string" ? result.whatsapp_group_url : null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to retrieve ticket.");
    } finally {
      setLoading(false);
    }
  }

  if (registration) {
    return <TicketModal registration={registration} eventTitle={eventTitle} whatsappGroupUrl={whatsappGroupUrl} onClose={onClose} />;
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="modal-card lookup-card" role="dialog" aria-modal="true" aria-labelledby="lookup-title">
        <button className="icon-button modal-close" type="button" onClick={onClose} aria-label="Close">
          <X size={20} />
        </button>
        <span className="eyebrow">YOUR PASS, REISSUED</span>
        <h2 id="lookup-title">Retrieve your ticket</h2>
        <p>Enter the same USN and email address used when you registered.</p>
        <form className="stack-form" onSubmit={lookup}>
          <label>USN<input value={usn} onChange={(event) => setUsn(event.target.value)} required autoComplete="off" /></label>
          <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="register-gradient-button full-width" type="submit" disabled={loading}>
            {loading ? "Looking up…" : "Find my ticket"}
          </button>
        </form>
      </section>
    </div>
  );
}
