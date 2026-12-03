"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import RegistrationModal from "@/components/RegistrationModal";
import TicketModal from "@/components/TicketModal";
import type { Registration } from "@/lib/types";

type Props = {
  eventTitle: string;
  ticketPrice: number;
  registrationsFull: boolean;
  whatsappGroupUrl: string | null;
  disabledReason?: "closed" | "sold-out";
};

export default function RegistrationForm({ eventTitle, ticketPrice, registrationsFull, whatsappGroupUrl, disabledReason }: Props) {
  const [modalOpen, setModalOpen] = useState(false);
  const [ticket, setTicket] = useState<{ registration: Registration; whatsappGroupUrl: string | null } | null>(null);
  const label = disabledReason === "sold-out"
    ? "Registrations Full"
    : disabledReason === "closed"
      ? "Registrations Closed"
      : `Register Now${ticketPrice === 0 ? " — Free" : ` — ₹${ticketPrice}`}`;

  function openRegistration() {
    if (!disabledReason) setModalOpen(true);
  }

  function showTicket(registration: Registration, currentGroupUrl?: string | null) {
    setTicket({
      registration,
      whatsappGroupUrl: currentGroupUrl === undefined ? whatsappGroupUrl : currentGroupUrl,
    });
  }

  return (
    <>
      <div className="registration-cta-wrap">
        <button className="register-gradient-button desktop-register-cta" type="button" onClick={openRegistration} disabled={Boolean(disabledReason)}>
          {label} {!disabledReason && <ArrowRight size={19} />}
        </button>
      </div>
      <div className="mobile-register-bar">
        <span>{ticketPrice === 0 ? "Free entry" : `Entry · ₹${ticketPrice}`}<small>{disabledReason ? label : "Secure your place"}</small></span>
        <button className="register-gradient-button" type="button" onClick={openRegistration} disabled={Boolean(disabledReason)}>
          {label} {!disabledReason && <ArrowRight size={17} />}
        </button>
      </div>
      {modalOpen && (
        <RegistrationModal
          eventTitle={eventTitle}
          ticketPrice={ticketPrice}
          registrationsFull={registrationsFull}
          onClose={() => setModalOpen(false)}
          onTicket={showTicket}
        />
      )}
      {ticket && <TicketModal registration={ticket.registration} eventTitle={eventTitle} whatsappGroupUrl={ticket.whatsappGroupUrl} onClose={() => setTicket(null)} />}
    </>
  );
}
