import { describe, expect, it } from "vitest";
import { extractQrToken, getTicketUrl } from "@/lib/qr";
import { QR_TOKEN_SCHEMA } from "@/lib/rules";

const token = "a".repeat(64);

describe("QR ticket tokens", () => {
  it("builds an unguessable ticket URL", () => {
    expect(getTicketUrl(token)).toMatch(new RegExp(`/ticket/${token}$`));
  });
  it("extracts a token from a raw token, a ticket URL or surrounding text", () => {
    expect(extractQrToken(token)).toBe(token);
    expect(extractQrToken(`https://hackathon.example.com/ticket/${token}`)).toBe(token);
    expect(extractQrToken(`Scan: https://hackathon.example.com/ticket/${token.toUpperCase()} `)).toBe(token);
  });
  it("rejects short, non-hex or malformed tokens", () => {
    expect(extractQrToken("short")).toBeNull();
    expect(extractQrToken("z".repeat(64))).toBeNull();
    expect(extractQrToken("https://example.com/ticket/1234")).toBeNull();
    expect(QR_TOKEN_SCHEMA.safeParse("a".repeat(63)).success).toBe(false);
    expect(QR_TOKEN_SCHEMA.safeParse(token).success).toBe(true);
  });
});
