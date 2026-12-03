"use client";

import { useMemo, useState } from "react";
import { Copy, Download, Search } from "lucide-react";
import type { Registration } from "@/lib/types";

type Filter = "ALL" | "PAID" | "PENDING" | "REVOKED" | "CHECKED_IN";

function csvCell(value: string | number | null) {
  const text = value === null ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export default function RegistrationsTable({ registrations }: { registrations: Registration[] }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
  const [busyId, setBusyId] = useState("");
  const [actionError, setActionError] = useState("");
  const [copiedId, setCopiedId] = useState("");
  const filtered = useMemo(() => registrations.filter((registration) => {
    const matchesSearch = [
      registration.full_name,
      registration.usn,
      registration.email,
      registration.utr_number || "",
    ].some((value) => value.toLowerCase().includes(search.toLowerCase()));
    const matchesFilter = filter === "ALL" ||
      (filter === "CHECKED_IN" ? registration.checked_in : registration.payment_status === filter);
    return matchesSearch && matchesFilter;
  }), [filter, registrations, search]);

  function downloadCsv() {
    const paid = registrations.filter((registration) => registration.payment_status === "PAID");
    const columns = ["Name", "USN", "Email", "Phone", "Department", "Semester", "Payment Amount (INR)", "UPI Ref / UTR", "Checked In"];
    const lines = [
      columns.map(csvCell).join(","),
      ...paid.map((registration) => [
        registration.full_name,
        registration.usn,
        registration.email,
        registration.phone,
        registration.department,
        registration.semester,
        registration.amount_paid_inr,
        registration.utr_number,
        registration.checked_in ? "Yes" : "No",
      ].map(csvCell).join(",")),
    ];
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" }));
    link.download = "nexus-paid-registrations.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  async function copyUtr(registration: Registration) {
    if (!registration.utr_number) return;
    setActionError("");
    try {
      await navigator.clipboard.writeText(registration.utr_number);
      setCopiedId(registration.id);
      window.setTimeout(() => setCopiedId(""), 1800);
    } catch {
      setActionError("Could not copy the UTR. Please copy it manually.");
    }
  }

  async function toggleStatus(registration: Registration) {
    setActionError("");
    setBusyId(registration.id);
    try {
      const response = await fetch("/api/admin/toggle-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registrationId: registration.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update registration status.");
      window.location.reload();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not update registration status.");
      setBusyId("");
    }
  }

  return (
    <section className="admin-panel registrations-panel">
      <div className="panel-heading table-heading">
        <div><span className="eyebrow">ATTENDEE LIST</span><h2>Registrations <span className="count-bubble">{registrations.length}</span></h2></div>
        <button className="button button-outline" type="button" onClick={downloadCsv}><Download size={16} /> Download CSV</button>
      </div>
      <div className="table-controls">
        <label className="search-field"><Search size={16} /><input placeholder="Search name, USN, email, UTR…" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        <div className="filter-tabs" role="group" aria-label="Filter registrations">
          {(["ALL", "PAID", "PENDING", "REVOKED", "CHECKED_IN"] as Filter[]).map((item) => (
            <button type="button" key={item} className={filter === item ? "active" : ""} onClick={() => setFilter(item)}>{item.replace("_", " ")}</button>
          ))}
        </div>
      </div>
      {actionError && <p className="form-error admin-table-error" role="alert">{actionError}</p>}
      <div className="table-scroll">
        <table>
          <thead><tr><th>Attendee</th><th>USN</th><th>Contact</th><th>Payment</th><th>UTR / Ref ID</th><th>Check-in</th><th>Action</th></tr></thead>
          <tbody>
            {filtered.map((registration) => (
              <tr key={registration.id}>
                <td><strong>{registration.full_name}</strong><small>{registration.department || "—"}</small></td>
                <td>{registration.usn}</td>
                <td><span>{registration.email}</span><small>{registration.phone}</small></td>
                <td><span className={`table-status ${registration.payment_status.toLowerCase()}`}>{registration.payment_status}</span></td>
                <td><div className="utr-cell">
                  {registration.utr_number
                    ? <><span className="utr-badge font-mono">{registration.utr_number}</span><button className="copy-utr-button" type="button" onClick={() => void copyUtr(registration)} aria-label="Copy UTR">{copiedId === registration.id ? "Copied!" : <Copy size={13} />}</button></>
                    : <span className="utr-missing">—</span>}
                </div></td>
                <td><span className={`table-status ${registration.checked_in ? "checked" : "not-checked"}`}>{registration.checked_in ? "CHECKED IN" : "NOT YET"}</span><small>{registration.checked_in_at ? new Date(registration.checked_in_at).toLocaleString("en-IN") : "—"}</small></td>
                <td>{registration.payment_status === "PAID" || registration.payment_status === "REVOKED"
                  ? <button className="status-toggle-button" type="button" onClick={() => void toggleStatus(registration)} disabled={Boolean(busyId)}>{busyId === registration.id ? "Saving…" : registration.payment_status === "PAID" ? "Revoke" : "Restore"}</button>
                  : "—"}</td>
              </tr>
            ))}
            {!filtered.length && <tr><td className="empty-table" colSpan={7}>No registrations match this view.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
