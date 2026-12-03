"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Download, X } from "lucide-react";
import type { Registration } from "@/lib/types";

type Props = {
  registration: Registration;
  eventTitle: string;
  whatsappGroupUrl?: string | null;
  onClose: () => void;
};

export default function TicketModal({ registration, eventTitle, whatsappGroupUrl, onClose }: Props) {
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [downloading, setDownloading] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!registration.qr_token) return;
    QRCode.toDataURL(registration.qr_token, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: "H",
      color: { dark: "#111827", light: "#ffffff" },
    }).then(setQrDataUrl).catch((error: unknown) => {
      console.error("Could not generate ticket QR code:", error);
    });
  }, [registration.qr_token]);

  async function downloadTicket() {
    if (!qrDataUrl || !canvasRef.current) return;
    setDownloading(true);
    try {
      const canvas = canvasRef.current;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas is not supported in this browser.");
      const width = 900;
      const height = 1180;
      canvas.width = width;
      canvas.height = height;
      context.fillStyle = "#0B0F17";
      context.fillRect(0, 0, width, height);
      context.fillStyle = "#111827";
      context.fillRect(0, 0, width, 260);
      const logo = new Image();
      logo.src = "/nexus-logo.png";
      await new Promise<void>((resolve, reject) => {
        logo.onload = () => resolve();
        logo.onerror = () => reject(new Error("Could not load Nexus logo."));
      });
      context.fillStyle = "#16181D";
      context.fillRect(64, 42, 116, 116);
      context.strokeStyle = "rgba(56,189,248,.45)";
      context.lineWidth = 2;
      context.strokeRect(64, 42, 116, 116);
      context.drawImage(logo, 66, 44, 112, 112);
      context.fillStyle = "#38BDF8";
      context.font = "700 24px Arial";
      context.fillText("NEXUS  /  OFFICIAL ENTRY PASS", 210, 78);
      context.fillStyle = "#ffffff";
      context.font = "700 42px Arial";
      context.fillText(eventTitle.slice(0, 32), 210, 137);
      context.fillStyle = "#a9b5ca";
      context.font = "700 26px Arial";
      context.fillText("ATTENDEE", 70, 340);
      context.fillStyle = "#ffffff";
      context.font = "700 48px Arial";
      context.fillText(registration.full_name.slice(0, 30), 70, 400);
      context.font = "30px Arial";
      context.fillText(`USN  ${registration.usn}`, 70, 465);
      context.fillText(`Department  ${registration.department || "-"}`, 70, 520);
      context.fillText(`UPI Ref  ${registration.utr_number || "Confirmed"}`, 70, 575);
      const image = new Image();
      image.src = qrDataUrl;
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("Could not load QR code."));
      });
      context.fillStyle = "#ffffff";
      context.fillRect(270, 640, 360, 360);
      context.drawImage(image, 290, 660, 320, 320);
      context.fillStyle = "#a9b5ca";
      context.font = "24px Arial";
      context.textAlign = "center";
      context.fillText("Present this pass at the event entrance", width / 2, 1070);
      const link = document.createElement("a");
      link.download = `Nexus_Pass_${registration.usn.replace(/[^a-zA-Z0-9_-]/g, "_")}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (error) {
      console.error("Could not download ticket:", error);
      window.alert("The ticket could not be downloaded. Please try again.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="ticket-modal modal-card" role="dialog" aria-modal="true" aria-labelledby="ticket-title">
        <button className="icon-button modal-close" type="button" onClick={onClose} aria-label="Close ticket">
          <X size={20} />
        </button>
        <div className="ticket-top">
          <div className="ticket-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="nexus-logo-badge" src="/nexus-logo.png" alt="Nexus Logo" />
            <span className="eyebrow">NEXUS OFFICIAL ENTRY PASS</span>
          </div>
          <h2 id="ticket-title">{eventTitle}</h2>
        </div>
        <div className="ticket-details">
          <div className="ticket-person"><span>ATTENDEE</span><strong>{registration.full_name}</strong></div>
          <div className="ticket-grid">
            <div><span>USN</span><strong>{registration.usn}</strong></div>
            <div><span>DEPARTMENT</span><strong>{registration.department || "—"}</strong></div>
            <div className="payment-id"><span>UPI REF / UTR</span><strong>{registration.utr_number || "Confirmed"}</strong></div>
            <span className="status-pill">PAID</span>
          </div>
          <div className="ticket-qr">
            {qrDataUrl ? <img src={qrDataUrl} alt="Your signed Nexus entry QR code" /> : <div className="qr-placeholder">Preparing secure QR…</div>}
            <p>Show this pass at the event entrance</p>
          </div>
          <button className="button button-dark full-width" type="button" onClick={downloadTicket} disabled={!qrDataUrl || downloading}>
            <Download size={17} /> {downloading ? "Preparing pass…" : "Download ticket"}
          </button>
          {whatsappGroupUrl && (
            <aside className="whatsapp-group-card">
              <strong>Join the below group</strong>
              <p>Join the official WhatsApp group for event updates and important announcements.</p>
              <a href={whatsappGroupUrl} target="_blank" rel="noopener noreferrer">Join WhatsApp group</a>
            </aside>
          )}
        </div>
        <canvas ref={canvasRef} className="hidden-canvas" aria-hidden="true" />
      </section>
    </div>
  );
}
