"use client";

import { useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import type { Registration } from "@/lib/types";

type Filter = "ALL" | "PAID" | "PENDING" | "CHECKED_IN";

function csvCell(value: string | number | null) {
  const text = value === null ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export default function RegistrationsTable({ registrations }: { registrations: Registration[] }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
  const filtered = useMemo(() => registrations.filter((registration) => {
    const matchesSearch = [
      registration.full_name,
      registration.usn,
      registration.email,
      registration.razorpay_payment_id || "",
    ].some((value) => value.toLowerCase().includes(search.toLowerCase()));
    const matchesFilter = filter === "ALL" ||
      (filter === "CHECKED_IN" ? registration.checked_in : registration.payment_status === filter);
    return matchesSearch && matchesFilter;
  }), [filter, registrations, search]);

  function downloadCsv() {
    const paid = registrations.filter((registration) => registration.payment_status === "PAID");
    const columns = ["Name", "USN", "Email", "Phone", "Department", "Semester", "Payment ID", "Checked In"];
    const lines = [
      columns.map(csvCell).join(","),
      ...paid.map((registration) => [
        registration.full_name,
        registration.usn,
        registration.email,
        registration.phone,
        registration.department,
        registration.semester,
        registration.razorpay_payment_id,
        registration.checked_in ? "Yes" : "No",
      ].map(csvCell).join(",")),
    ];
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" }));
    link.download = "nexus-paid-registrations.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <section className="admin-panel registrations-panel">
      <div className="panel-heading table-heading">
        <div><span className="eyebrow">ATTENDEE LIST</span><h2>Registrations <span className="count-bubble">{registrations.length}</span></h2></div>
        <button className="button button-outline" type="button" onClick={downloadCsv}><Download size={16} /> Download CSV</button>
      </div>
      <div className="table-controls">
        <label className="search-field"><Search size={16} /><input placeholder="Search name, USN, email, payment ID…" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        <div className="filter-tabs" role="group" aria-label="Filter registrations">
          {(["ALL", "PAID", "PENDING", "CHECKED_IN"] as Filter[]).map((item) => (
            <button type="button" key={item} className={filter === item ? "active" : ""} onClick={() => setFilter(item)}>{item.replace("_", " ")}</button>
          ))}
        </div>
      </div>
      <div className="table-scroll">
        <table>
          <thead><tr><th>Attendee</th><th>USN</th><th>Contact</th><th>Payment</th><th>Check-in</th></tr></thead>
          <tbody>
            {filtered.map((registration) => (
              <tr key={registration.id}>
                <td><strong>{registration.full_name}</strong><small>{registration.department || "—"}</small></td>
                <td>{registration.usn}</td>
                <td><span>{registration.email}</span><small>{registration.phone}</small></td>
                <td><span className={`table-status ${registration.payment_status.toLowerCase()}`}>{registration.payment_status}</span><small>{registration.razorpay_payment_id || "Awaiting payment"}</small></td>
                <td><span className={`table-status ${registration.checked_in ? "checked" : "not-checked"}`}>{registration.checked_in ? "CHECKED IN" : "NOT YET"}</span><small>{registration.checked_in_at ? new Date(registration.checked_in_at).toLocaleString("en-IN") : "—"}</small></td>
              </tr>
            ))}
            {!filtered.length && <tr><td className="empty-table" colSpan={5}>No registrations match this view.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
