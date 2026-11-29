"use client";

import { useState } from "react";
import { Ticket } from "lucide-react";
import TicketLookupModal from "@/components/TicketLookupModal";

export default function TicketLookupModalButton({ eventTitle }: { eventTitle: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="retrieve-button" type="button" onClick={() => setOpen(true)}><Ticket size={16} /><span>My Ticket</span></button>
      {open && <TicketLookupModal eventTitle={eventTitle} onClose={() => setOpen(false)} />}
    </>
  );
}
