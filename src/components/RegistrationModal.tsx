"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { ArrowLeft, ArrowRight, Check, Copy, LoaderCircle, X } from "lucide-react";
import type { Registration } from "@/lib/types";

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
  const [step, setStep] = useState<1 | 2>(1);
  const [utr, setUtr] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const upiId = process.env.NEXT_PUBLIC_CLUB_UPI_ID ?? "";
  const upiName = process.env.NEXT_PUBLIC_CLUB_UPI_NAME || "Club Nexus";
  const upiUri = useMemo(() => upiId
    ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(upiName)}&am=${ticketPrice}&cu=INR&tn=${encodeURIComponent(`NEXUS-${form.usn}`)}`
    : "", [form.usn, ticketPrice, upiId, upiName]);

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

  useEffect(() => {
    if (step !== 2 || !upiUri) return;
    let active = true;
    QRCode.toDataURL(upiUri, {
      width: 280,
      margin: 2,
      errorCorrectionLevel: "H",
      color: { dark: "#000000", light: "#ffffff" },
    }).then((dataUrl) => {
      if (active) setQrDataUrl(dataUrl);
    }).catch((cause: unknown) => {
      console.error("Could not generate UPI QR code:", cause);
      if (active) setError("Could not prepare the UPI QR code. Please refresh and try again.");
    });
    return () => {
      active = false;
    };
  }, [step, upiUri]);

  function proceedToPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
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
    setLoading(true);
    try {
      const response = await fetch("/api/register-free", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not complete registration.");
      onTicket(result.registration as Registration);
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
    if (!/^[a-zA-Z0-9]{12}$/.test(utr.trim())) {
      setError("Enter the 12-character UPI reference / UTR ID without spaces.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/register-upi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, utr_number: utr.trim().toUpperCase() }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not complete registration.");
      onTicket(result.registration as Registration);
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
          <p>{step === 1 ? "Save your seat. Your verified entry pass arrives after registration." : "Scan the QR code or open your UPI app to pay."}</p>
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
            <button className="register-gradient-button modal-submit" type="submit" disabled={loading}>
              {loading ? <><LoaderCircle className="spin" size={18} /> Processing…</> : <>{ticketPrice === 0 ? "Reserve free place" : `Proceed to Pay ₹${ticketPrice}`} <ArrowRight size={18} /></>}
            </button>
            <p className="registration-secure-note">{ticketPrice === 0 ? "No payment required. Your pass will be ready immediately." : "Pay using any UPI app, then submit the UPI reference ID."}</p>
          </form>
        ) : (
          <form className="registration-modal-form upi-payment-form" onSubmit={submitUtr}>
            <div className="upi-amount">Pay exactly <strong>₹{ticketPrice}</strong></div>
            {qrDataUrl ? <div className="upi-qr-frame"><img src={qrDataUrl} alt="Scan to pay with any UPI app" /></div> : <div className="upi-qr-frame upi-qr-loading"><LoaderCircle className="spin" size={22} /> Preparing QR…</div>}
            <div className="upi-id-row">
              <span><small>CLUB UPI ID</small><strong>{upiId || "Not configured"}</strong></span>
              <button className="button button-outline" type="button" onClick={copyUpiId} disabled={!upiId}>{copied ? <><Check size={15} /> Copied!</> : <><Copy size={15} /> Copy UPI ID</>}</button>
            </div>
            <a className="register-gradient-button upi-open-link" href={upiUri || undefined} aria-disabled={!upiUri}>Open UPI App to Pay</a>
            <label className="utr-input-label required-label"><span>12-Digit UPI Reference / UTR Number <em>*</em></span>
              <input value={utr} onChange={(e) => setUtr(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12))} required minLength={12} maxLength={12} pattern="[A-Za-z0-9]{12}" autoComplete="off" placeholder="Enter your 12-character UTR" />
            </label>
            <p className="utr-helper">Find the UPI Ref ID in your payment details in GPay, PhonePe, Paytm, or BHIM. Use the 12-character reference without spaces.</p>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="upi-actions">
              <button className="button button-outline" type="button" onClick={() => { setError(""); setStep(1); }} disabled={loading}><ArrowLeft size={16} /> Back</button>
              <button className="register-gradient-button modal-submit" type="submit" disabled={loading || !qrDataUrl}>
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
