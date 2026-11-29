"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import RegistrationModal from "@/components/RegistrationModal";
import TicketModal from "@/components/TicketModal";
import type { Registration } from "@/lib/types";

type Props = {
  eventTitle: string;
  ticketPrice: number;
  disabledReason?: "closed" | "sold-out";
};

export default function RegistrationForm({ eventTitle, ticketPrice, disabledReason }: Props) {
  const [modalOpen, setModalOpen] = useState(false);
  const [ticket, setTicket] = useState<Registration | null>(null);
  const label = disabledReason === "sold-out"
    ? "Sold Out"
    : disabledReason === "closed"
      ? "Registrations Closed"
      : `Register Now${ticketPrice === 0 ? " — Free" : ` — ₹${ticketPrice}`}`;

  function openRegistration() {
    if (!disabledReason) setModalOpen(true);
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
          onClose={() => setModalOpen(false)}
          onTicket={setTicket}
        />
      )}
      {ticket && <TicketModal registration={ticket} eventTitle={eventTitle} onClose={() => setTicket(null)} />}
    </>
  );
}
