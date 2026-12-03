"use client";

import { FormEvent, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, Download, LoaderCircle, X } from "lucide-react";
import type { Registration } from "@/lib/types";

type Props = {
  eventTitle: string;
  ticketPrice: number;
  registrationsFull: boolean;
  onClose: () => void;
  onTicket: (registration: Registration, whatsappGroupUrl?: string | null) => void;
};

const emptyForm = {
  fullName: "",
  usn: "",
  email: "",
  phone: "",
  department: "",
  semester: "",
};

export default function RegistrationModal({ eventTitle, ticketPrice, registrationsFull, onClose, onTicket }: Props) {
  const [form, setForm] = useState(emptyForm);
  const [step, setStep] = useState<1 | 2>(1);
  const [utr, setUtr] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const upiId = process.env.NEXT_PUBLIC_CLUB_UPI_ID ?? "";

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

  function proceedToPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (registrationsFull) {
      setError("Registrations are full for this event.");
      return;
    }
    if (!event.currentTarget.reportValidity()) return;
    if (!/^\d{10}$/.test(form.phone)) {
      setError("Enter a 10-digit phone number.");
      return;
    }
    if (ticketPrice > 0 && !upiId) {
      setError("UPI payment is not configured. Please contact the event team.");
      return;
    }
    if (ticketPrice === 0) {
      void submitFreeRegistration();
      return;
    }
    setStep(2);
  }

  async function submitFreeRegistration() {
    if (registrationsFull) {
      setError("Registrations are full for this event.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/register-free", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not complete registration.");
      onTicket(result.registration as Registration, result.event?.whatsapp_group_url);
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to complete registration.");
    } finally {
      setLoading(false);
    }
  }

  async function submitUtr(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (registrationsFull) {
      setError("Registrations are full for this event.");
      return;
    }
    const utrNumber = utr.trim().replace(/\s/g, "");
    if (!/^\d{12}$/.test(utrNumber)) {
      setError("Enter a valid 12-digit numeric UTR.");
      return;
    }
    if (/^(\d)\1{11}$/.test(utrNumber)) {
      setError("Enter the actual UTR from your payment; repeated-digit numbers are not valid.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/register-upi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, utr_number: utrNumber }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not complete registration.");
      onTicket(result.registration as Registration, result.event?.whatsapp_group_url);
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to complete registration.");
    } finally {
      setLoading(false);
    }
  }

  async function copyUpiId() {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Could not copy the UPI ID. Please copy it manually.");
    }
  }

  async function downloadPaymentQr() {
    try {
      const response = await fetch("/payment_qr.jpeg");
      if (!response.ok) throw new Error("Could not download the payment QR code.");
      const objectUrl = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = "nexus-payment-qr.jpeg";
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not download the payment QR code.");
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
          <p>{step === 1 ? "Save your seat. Your verified entry pass arrives after registration." : "Pay using the static QR code or UPI ID, then enter your 12-digit UTR."}</p>
        </header>
        {step === 1 ? (
          <form className="registration-modal-form" onSubmit={proceedToPayment}>
            <div className="registration-input-grid">
              <label className="input-wide required-label"><span>Full name <em>*</em></span><input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required maxLength={120} autoComplete="name" placeholder="Your full name" /></label>
              <label className="required-label"><span>USN <em>*</em></span><input value={form.usn} onChange={(e) => setForm({ ...form, usn: e.target.value.toUpperCase().trim() })} required maxLength={40} autoComplete="off" placeholder="1XX23CS001" /></label>
              <label className="required-label"><span>Phone number <em>*</em></span><input type="tel" inputMode="numeric" pattern="[0-9]{10}" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} required maxLength={10} autoComplete="tel" placeholder="10-digit number" /></label>
              <label className="input-wide required-label"><span>College email <em>*</em></span><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required maxLength={254} autoComplete="email" placeholder="you@college.edu" /></label>
              <label><span>Department <em className="optional-label">(Optional)</em></span><input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} maxLength={80} placeholder="Computer Science" /></label>
              <label><span>Semester <em className="optional-label">(Optional)</em></span><input value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} maxLength={20} placeholder="5th" /></label>
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="register-gradient-button modal-submit" type="submit" disabled={loading || registrationsFull}>
              {loading ? <><LoaderCircle className="spin" size={18} /> Processing…</> : <>{ticketPrice === 0 ? "Reserve free place" : `Proceed to Pay ₹${ticketPrice}`} <ArrowRight size={18} /></>}
            </button>
            <p className="registration-secure-note">{ticketPrice === 0 ? "No payment required. Your pass will be ready immediately." : "Pay using any UPI app, then submit the UPI reference ID."}</p>
          </form>
        ) : (
          <form className="registration-modal-form upi-payment-form" onSubmit={submitUtr}>
            <div className="upi-amount">Pay exactly <strong>₹{ticketPrice}</strong> via the QR code or UPI ID, then enter your 12-digit UTR below.</div>
            <div className="upi-qr-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/payment_qr.jpeg" alt="Static Nexus payment QR code" />
            </div>
            <a className="button button-outline upi-download-link" href="/payment_qr.jpeg" download="nexus-payment-qr.jpeg" onClick={(click) => {
              click.preventDefault();
              void downloadPaymentQr();
            }}><Download size={15} /> Download QR</a>
            <div className="upi-id-row">
              <span><small>CLUB UPI ID</small><strong>{upiId || "Not configured"}</strong></span>
              <button className="button button-outline" type="button" onClick={copyUpiId} disabled={!upiId}>{copied ? <><Check size={15} /> Copied!</> : <><Copy size={15} /> Copy UPI ID</>}</button>
            </div>
            <label className="utr-input-label required-label"><span>12-Digit UPI Reference / UTR Number <em>*</em></span>
              <input value={utr} onChange={(e) => setUtr(e.target.value)} required maxLength={32} inputMode="numeric" autoComplete="off" placeholder="Enter your 12-digit UTR" />
            </label>
            <p className="utr-helper">Find the 12-digit UTR in your payment details in GPay, PhonePe, Paytm, or BHIM. Spaces are ignored.</p>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="upi-actions">
              <button className="button button-outline" type="button" onClick={() => { setError(""); setStep(1); }} disabled={loading}><ArrowLeft size={16} /> Back</button>
              <button className="register-gradient-button modal-submit" type="submit" disabled={loading || registrationsFull}>
                {loading ? <><LoaderCircle className="spin" size={18} /> Processing…</> : <>Verify &amp; Get Entry Pass <ArrowRight size={18} /></>}
              </button>
            </div>
            <p className="registration-secure-note">The submitted UTR is recorded for reconciliation; submission alone does not confirm settlement with your bank.</p>
          </form>
        )}
      </section>
    </div>
  );
}
