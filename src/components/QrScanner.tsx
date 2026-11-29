"use client";

import { useEffect, useRef } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";

export default function QrScanner({ onScan }: { onScan: (decodedText: string) => void }) {
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      "nexus-qr-reader",
      { fps: 10, qrbox: { width: 250, height: 250 }, rememberLastUsedCamera: true },
      false,
    );
    scannerRef.current = scanner;
    scanner.render((decodedText) => onScanRef.current(decodedText), () => undefined);
    return () => {
      void scanner.clear().catch((error: unknown) => console.error("Could not stop QR scanner:", error));
      scannerRef.current = null;
    };
  }, []);

  return <div id="nexus-qr-reader" className="qr-scanner-reader" />;
}
