import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { verifyAdminUser } from "@/lib/auth";
import ScannerClient from "@/components/ScannerClient";
import NexusBrand from "@/components/NexusBrand";

export const dynamic = "force-dynamic";

export default async function ScanPage() {
  const admin = await verifyAdminUser();
  if (!admin) redirect("/login");
  return (
    <main className="scanner-page">
      <header className="scanner-topbar">
        <Link href="/admin" className="back-link"><ArrowLeft size={16} /> Dashboard</Link>
        <NexusBrand subtitle="ENTRY CONTROL" />
        <span className="scanner-admin">{admin.email}</span>
      </header>
      <ScannerClient />
    </main>
  );
}
