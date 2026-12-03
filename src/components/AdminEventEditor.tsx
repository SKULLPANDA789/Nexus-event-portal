"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import { ImagePlus, Save, Upload } from "lucide-react";
import type { ActiveEvent } from "@/lib/types";

function toLocalDateTime(value: string) {
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
}

export default function AdminEventEditor({ initialEvent }: { initialEvent: ActiveEvent }) {
  const [event, setEvent] = useState({
    title: initialEvent.title,
    subtitle: initialEvent.subtitle || "",
    description: initialEvent.description,
    event_date: toLocalDateTime(initialEvent.event_date),
    venue: initialEvent.venue,
    ticket_price_inr: initialEvent.ticket_price_inr,
    max_capacity: initialEvent.max_capacity,
    poster_url: initialEvent.poster_url || "",
    whatsapp_group_url: initialEvent.whatsapp_group_url || "",
    is_registration_open: initialEvent.is_registration_open,
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function uploadPoster(file: File) {
    setError("");
    setMessage("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Poster images must be 5 MB or smaller.");
      return;
    }
    setBusy(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/admin/poster", { method: "POST", body });
      const result = await response.json() as { posterUrl?: string; error?: string };
      const posterUrl = result.posterUrl;
      if (!response.ok || !posterUrl) {
        throw new Error(result.error || "Poster upload failed.");
      }
      setEvent((current) => ({ ...current, poster_url: posterUrl }));
      setMessage("Poster uploaded. Save changes to publish it.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Poster upload failed.");
    } finally {
      setBusy(false);
    }
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) void uploadPoster(file);
    event.target.value = "";
  }

  async function save(eventSubmit: FormEvent<HTMLFormElement>) {
    eventSubmit.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/event", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...event,
          subtitle: event.subtitle || null,
          poster_url: event.poster_url || null,
          whatsapp_group_url: event.whatsapp_group_url.trim() || null,
          event_date: new Date(event.event_date).toISOString(),
          ticket_price_inr: Number(event.ticket_price_inr),
          max_capacity: Number(event.max_capacity),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save event.");
      setMessage("Event saved. The public home page has been refreshed.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save event.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="admin-panel editor-panel" onSubmit={save}>
      <div className="panel-heading">
        <div><span className="eyebrow">PUBLIC PAGE</span><h2>Event details</h2></div>
        <span className="panel-icon"><ImagePlus size={19} /></span>
      </div>
      <div className="poster-upload">
        {event.poster_url ? <img src={event.poster_url} alt="Current event poster preview" /> : <div className="poster-preview-empty"><ImagePlus size={24} /><span>Poster preview</span></div>}
        <div className="poster-upload-copy">
          <strong>Event poster</strong><small>JPEG, PNG or WebP · up to 5 MB</small>
          <label className="button button-outline upload-button"><Upload size={15} /> Upload image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={onFileChange} /></label>
        </div>
      </div>
      <div className="form-grid admin-form-grid">
        <label className="span-two">Event title<input value={event.title} onChange={(e) => setEvent({ ...event, title: e.target.value })} required maxLength={180} /></label>
        <label className="span-two">Subtitle<input value={event.subtitle} onChange={(e) => setEvent({ ...event, subtitle: e.target.value })} maxLength={180} /></label>
        <label className="span-two">Description<textarea value={event.description} onChange={(e) => setEvent({ ...event, description: e.target.value })} required rows={4} maxLength={2000} /></label>
        <label>Date &amp; time<input type="datetime-local" value={event.event_date} onChange={(e) => setEvent({ ...event, event_date: e.target.value })} required /></label>
        <label>Venue<input value={event.venue} onChange={(e) => setEvent({ ...event, venue: e.target.value })} required maxLength={180} /></label>
        <label>Ticket price (₹)<input type="number" min="0" step="1" value={event.ticket_price_inr} onChange={(e) => setEvent({ ...event, ticket_price_inr: Number(e.target.value) })} required /></label>
        <label>Maximum capacity<input type="number" min="1" step="1" value={event.max_capacity} onChange={(e) => setEvent({ ...event, max_capacity: Number(e.target.value) })} required /></label>
        <label className="span-two">WhatsApp Group Link<input type="url" value={event.whatsapp_group_url} onChange={(e) => setEvent({ ...event, whatsapp_group_url: e.target.value })} maxLength={500} placeholder="https://chat.whatsapp.com/…" /></label>
      </div>
      <label className="toggle-row"><span><strong>Registration open</strong><small>Allow students to register for this event</small></span><input type="checkbox" checked={event.is_registration_open} onChange={(e) => setEvent({ ...event, is_registration_open: e.target.checked })} /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p className="form-success" role="status">{message}</p>}
      <button className="button button-dark" type="submit" disabled={busy}><Save size={16} /> {busy ? "Saving…" : "Save event changes"}</button>
    </form>
  );
}
