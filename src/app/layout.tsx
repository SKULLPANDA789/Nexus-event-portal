import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nexus — Ideas into Experiences",
  description: "Register for the latest Nexus club event and receive your verified digital entry pass.",
  icons: { icon: "/nexus-logo.png", shortcut: "/nexus-logo.png", apple: "/nexus-logo.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      </body>
    </html>
  );
}
