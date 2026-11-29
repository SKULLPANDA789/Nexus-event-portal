"use client";

import { FormEvent, useEffect, useState } from "react";
import { ArrowRight, LoaderCircle, X } from "lucide-react";
import type { Registration } from "@/lib/types";

declare global {
  interface Window {
    Razorpay?: new (options: {
      key: string;
      amount: number;
      currency: string;
      name: string;
      description: string;
      order_id: string;
      prefill: { name: string; email: string; contact: string };
      handler: (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => void;
      modal: { ondismiss: () => void };
      theme: { color: string };
    }) => { open: () => void };
  }
}

type Props = {
  eventTitle: string;
  ticketPrice: number;
  onClose: () => void;
  onTicket: (registration: Registration) => void;
};

const emptyForm = {
  fullName: "",
  usn: "",
  email: "",
  phone: "",
  department: "",
  semester: "",
};

export default function RegistrationModal({ eventTitle, ticketPrice, onClose, onTicket }: Props) {
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !loading) onClose();
    }
    window.addEventListener("keydown", closeOnEscape);
    document.body.classList.add("dialog-open");
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      document.body.classList.remove("dialog-open");
    };
  }, [loading, onClose]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const order = await response.json();
      if (!response.ok) throw new Error(order.error || "Could not create checkout.");
      if (order.free) {
        onTicket(order.registration as Registration);
        onClose();
        return;
      }
      if (!window.Razorpay) throw new Error("Payment checkout is not ready. Refresh and try again.");

      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "NEXUS",
        description: order.eventTitle,
        order_id: order.orderId,
        prefill: { name: form.fullName, email: form.email, contact: form.phone },
        theme: { color: "#38BDF8" },
        modal: { ondismiss: () => setLoading(false) },
        handler: async (payment) => {
          try {
            const verified = await fetch("/api/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payment),
            });
            const result = await verified.json();
            if (!verified.ok) throw new Error(result.error || "Payment could not be verified.");
            onTicket(result.registration as Registration);
            onClose();
          } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Payment could not be verified.");
          } finally {
            setLoading(false);
          }
        },
      });
      checkout.open();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to start registration.");
      setLoading(false);
    }
  }

  return (
    <div className="registration-modal-backdrop" role="presentation" onMouseDown={(click) => {
      if (click.target === click.currentTarget && !loading) onClose();
    }}>
      <section className="registration-modal" role="dialog" aria-modal="true" aria-labelledby="registration-modal-title">
        <button className="registration-modal-close" type="button" onClick={onClose} aria-label="Close registration" disabled={loading}><X size={20} /></button>
        <header className="registration-modal-header">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="nexus-logo-badge" src="/nexus-logo.png" alt="Nexus Logo" />
          <div className="registration-modal-brand"><strong>NEXUS</strong><span>TURNING IDEAS INTO EXPERIENCES</span></div>
          <span className="registration-price">{ticketPrice === 0 ? "FREE" : `₹${ticketPrice}`}</span>
          <h2 id="registration-modal-title">{eventTitle}</h2>
          <p>Save your seat. Your verified entry pass arrives after registration.</p>
        </header>
        <form className="registration-modal-form" onSubmit={submit}>
          <div className="registration-input-grid">
            <label className="input-wide">Full name<input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required maxLength={120} autoComplete="name" placeholder="Your full name" /></label>
            <label>USN<input value={form.usn} onChange={(e) => setForm({ ...form, usn: e.target.value })} required maxLength={40} autoComplete="off" placeholder="1XX23CS001" /></label>
            <label>Phone number<input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required maxLength={30} autoComplete="tel" placeholder="+91 00000 00000" /></label>
            <label className="input-wide">College email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required maxLength={254} autoComplete="email" placeholder="you@college.edu" /></label>
            <label>Department <span>(optional)</span><input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} maxLength={80} placeholder="Computer Science" /></label>
            <label>Semester <span>(optional)</span><input value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} maxLength={20} placeholder="5th" /></label>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="register-gradient-button modal-submit" type="submit" disabled={loading}>
            {loading ? <><LoaderCircle className="spin" size={18} /> Processing…</> : <>{ticketPrice === 0 ? "Reserve free place" : "Continue to payment"} <ArrowRight size={18} /></>}
          </button>
          <p className="registration-secure-note">{ticketPrice === 0 ? "No payment required. Your pass will be ready immediately." : "Secure checkout powered by Razorpay."}</p>
        </form>
      </section>
    </div>
  );
}
