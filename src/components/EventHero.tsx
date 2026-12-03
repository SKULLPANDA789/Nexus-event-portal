"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Clock3, MapPin, Ticket, Users, X } from "lucide-react";
import type { ActiveEvent } from "@/lib/types";

type Props = { event: ActiveEvent; seatsLeft: number };

function countdownLabel(milliseconds: number) {
  const days = Math.ceil(milliseconds / 86_400_000);
  if (milliseconds <= 0 || days <= 1) return "Happening Soon";
  return `In ${days} days`;
}

export default function EventHero({ event, seatsLeft }: Props) {
  const [now, setNow] = useState<number | null>(null);
  const [posterOpen, setPosterOpen] = useState(false);
  const [imageError, setImageError] = useState(false);
  const eventTime = new Date(event.event_date).getTime();
  const countdown = now === null ? "Event countdown" : countdownLabel(eventTime - now);
  const date = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(event.event_date));
  const time = new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(event.event_date));
  const capacityProgress = Math.min(
    100,
    Math.max(0, ((event.max_capacity - seatsLeft) / event.max_capacity) * 100),
  );
  const hasPoster = Boolean(event.poster_url) && !imageError;

  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!posterOpen) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setPosterOpen(false);
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [posterOpen]);

  return (
    <section className="event-showcase" aria-labelledby="event-title">
      <div className="poster-frame">
        {hasPoster ? (
          <button
            type="button"
            className="poster-preview-button"
            onClick={() => setPosterOpen(true)}
            aria-label="View full event poster"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="event-poster" src={event.poster_url!} alt={`${event.title} event poster`} />
          </button>
        ) : (
          <div className="poster-fallback">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/nexus-logo.png" alt="Nexus" />
            <span>NEXUS EVENT</span>
          </div>
        )}
      </div>

      <div className="event-details-card">
        <div className="event-eyebrow"><span className="event-live-dot" /> NEXUS PRESENTS</div>
        <div className="event-title-row">
          <div>
            <h1 id="event-title">{event.title}</h1>
            {event.subtitle && <p className="event-subtitle">{event.subtitle}</p>}
          </div>
          <span className="countdown-pill"><Clock3 size={14} />{countdown}</span>
        </div>
        <p className="event-description">{event.description}</p>

        <div className="event-meta-grid">
          <div className="event-meta-item">
            <span className="meta-icon"><CalendarDays size={17} /></span>
            <span><small>DATE &amp; TIME</small><strong>{date}</strong><em>{time}</em></span>
          </div>
          <div className="event-meta-item">
            <span className="meta-icon"><MapPin size={17} /></span>
            <span><small>VENUE</small><strong>{event.venue}</strong></span>
          </div>
          <div className="event-meta-item">
            <span className="meta-icon"><Ticket size={17} /></span>
            <span><small>ENTRY FEE</small><strong>{event.ticket_price_inr === 0 ? "Free entry" : `₹${event.ticket_price_inr}`}</strong></span>
          </div>
          <div className="event-meta-item availability-item">
            <span className="meta-icon"><Users size={17} /></span>
            <span className="availability-copy"><small>AVAILABILITY</small><strong>{event.is_registration_open ? `${seatsLeft} spots left` : "Registrations closed"}</strong><span className="seat-progress"><i style={{ width: `${capacityProgress}%` }} /></span></span>
          </div>
        </div>
      </div>

      {posterOpen && hasPoster && (
        <div className="poster-lightbox" role="presentation" onMouseDown={(click) => {
          if (click.target === click.currentTarget) setPosterOpen(false);
        }}>
          <button className="poster-lightbox-close" type="button" onClick={() => setPosterOpen(false)} aria-label="Close poster preview"><X size={22} /></button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={event.poster_url!} alt={`${event.title} full event poster`} />
        </div>
      )}
    </section>
  );
}
