import type { Metadata } from "next";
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
      </body>
    </html>
  );
}
