import QRCode from "qrcode";
import { QR_TOKEN_SCHEMA } from "./rules";

export function getSiteOrigin(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}

export function getTicketUrl(token: string): string {
  return `${getSiteOrigin()}/ticket/${token}`;
}

export async function generateQrDataUrl(value: string): Promise<string> {
  return QRCode.toDataURL(value, {
    errorCorrectionLevel: "H",
    margin: 2,
    width: 420,
    color: { dark: "#0d080a", light: "#ffffff" },
  });
}

/** Accepts a scanned ticket URL, a raw 64-hex token, or text containing the ticket link. */
export function extractQrToken(input: string): string | null {
  const trimmed = input.trim();
  if (QR_TOKEN_SCHEMA.safeParse(trimmed).success) return trimmed.toLowerCase();

  const urlMatch = trimmed.match(/https?:\/\/[^\s]+/i);
  if (urlMatch) {
    try {
      const url = new URL(urlMatch[0]);
      const match = /^\/ticket\/([a-f0-9]{64})\/?$/i.exec(url.pathname);
      if (match) return match[1].toLowerCase();
    } catch {
      return null;
    }
  }
  return null;
}
