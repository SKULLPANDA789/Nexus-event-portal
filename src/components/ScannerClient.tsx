"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, CircleAlert, RotateCcw, ScanLine, ShieldX } from "lucide-react";
import QrScanner from "@/components/QrScanner";
import type { Registration } from "@/lib/types";

type ScanResult = {
  status: "VALID" | "ALREADY_USED" | "FORGED" | "INVALID" | "UNPAID" | "REVOKED";
  registration?: Registration;
  checkedInAt?: string | null;
  message?: string;
  error?: string;
};

export default function ScannerClient() {
  const [result, setResult] = useState<ScanResult | null>(null);
  const [scannerKey, setScannerKey] = useState(0);
  const [checking, setChecking] = useState(false);
  const inFlight = useRef(false);

  async function onScan(qrToken: string) {
    if (inFlight.current) return;
    inFlight.current = true;
    setChecking(true);
    try {
      const response = await fetch("/api/verify-ticket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qrToken }),
      });
      const body = await response.json() as ScanResult;
      setResult(response.ok ? body : { status: "INVALID", message: body.message, error: body.error });
    } catch (error) {
      setResult({ status: "INVALID", error: error instanceof Error ? error.message : "Network error." });
    } finally {
      setChecking(false);
    }
  }

  function scanNext() {
    inFlight.current = false;
    setResult(null);
    setScannerKey((value) => value + 1);
  }

  const approved = result?.status === "VALID";
  const alreadyUsed = result?.status === "ALREADY_USED";

  return (
    <div className="scanner-content">
      <div className="scanner-heading">
        <span className="eyebrow">NEXUS / EVENT DAY</span>
        <h1>Entry scanner<span>.</span></h1>
        <p>Scan a student’s official pass to validate their ticket and check them in.</p>
      </div>
      {!result ? (
        <section className="scanner-card">
          <div className="scanner-card-heading"><span className="scanner-icon"><ScanLine size={21} /></span><div><h2>Scan entry pass</h2><p>{checking ? "Checking ticket…" : "Point the rear camera at the ticket QR code."}</p></div><span className="camera-live"><i /> LIVE</span></div>
          <QrScanner key={scannerKey} onScan={onScan} />
          <p className="scanner-footnote">Camera access is used only to scan the QR code on a ticket.</p>
          <Link className="scanner-back-link" href="/admin"><ArrowLeft size={14} /> Back to dashboard</Link>
        </section>
      ) : (
        <section className={`scan-result-card ${approved ? "result-valid" : alreadyUsed ? "result-used" : "result-invalid"}`} role="status">
          <span className="result-symbol">{approved ? <Check size={34} /> : alreadyUsed ? <CircleAlert size={34} /> : <ShieldX size={34} />}</span>
          <span className="eyebrow">{approved ? "VALID ENTRY PASS" : alreadyUsed ? "ALREADY CHECKED IN" : "ENTRY NOT APPROVED"}</span>
          <h2>{result.status === "REVOKED" ? "TICKET REVOKED — INVALID PAYMENT" : approved ? "VALID ENTRY PASS" : alreadyUsed ? "ALREADY CHECKED IN" : "Ticket rejected."}</h2>
          {result.registration && <div className="result-attendee"><strong>{result.registration.full_name}</strong><span>{result.registration.usn}{result.registration.department ? ` · ${result.registration.department}` : ""}</span></div>}
          {alreadyUsed && result.checkedInAt && <p className="used-at">ALREADY CHECKED IN at {new Date(result.checkedInAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>}
          {!approved && !alreadyUsed && <p className="result-error">{result.message || result.error || (result.status === "UNPAID" ? "Payment has not been confirmed for this registration." : "This QR code is invalid or has been tampered with.")}</p>}
          <button className="button button-dark scan-next" onClick={scanNext} type="button"><RotateCcw size={17} /> Scan next pass</button>
        </section>
      )}
    </div>
  );
}
