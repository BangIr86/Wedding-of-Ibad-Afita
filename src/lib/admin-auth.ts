import crypto from "crypto";
import type { NextRequest, NextResponse } from "next/server";

export const ADMIN_COOKIE_NAME = "admin_session";
export const LEGACY_GENERATOR_COOKIE_NAME = "generator_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

/**
 * Resolves admin PIN: prioritizes ADMIN_PIN, falls back to GENERATOR_PIN.
 */
export function getConfiguredAdminPin(): string | null {
  const adminPin = process.env.ADMIN_PIN?.trim();
  if (adminPin && adminPin.length > 0) return adminPin;

  const generatorPin = process.env.GENERATOR_PIN?.trim();
  if (generatorPin && generatorPin.length > 0) return generatorPin;

  return null;
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

export function safePinCompare(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Buffer(a), sha256Buffer(b));
}

export function signAdminSession(pin: string, expiresAt: number): string {
  const payload = String(expiresAt);
  const sig = crypto
    .createHmac("sha256", `wedding-admin:${pin}`)
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(
  token: string | undefined,
  pin: string
): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [expiresRaw, sig] = parts;
  if (!expiresRaw || !sig) return false;

  const expiresAt = Number(expiresRaw);
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) {
    return false;
  }

  const expected = signAdminSession(pin, expiresAt);
  return safePinCompare(token, expected);
}

export function isAdminAuthenticated(request: NextRequest): boolean {
  const configuredPin = getConfiguredAdminPin();
  if (!configuredPin) return false;

  const adminToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (verifyAdminSessionToken(adminToken, configuredPin)) {
    return true;
  }

  const legacyToken = request.cookies.get(LEGACY_GENERATOR_COOKIE_NAME)?.value;
  if (verifyAdminSessionToken(legacyToken, configuredPin)) {
    return true;
  }

  return false;
}

export function attachAdminSessionCookie(
  response: NextResponse,
  pin: string
): void {
  const expiresAt = Date.now() + SESSION_TTL_SECONDS * 1000;
  const token = signAdminSession(pin, expiresAt);

  response.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearAdminSessionCookies(response: NextResponse): void {
  const expiredOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };
  response.cookies.set(ADMIN_COOKIE_NAME, "", expiredOpts);
  response.cookies.set(LEGACY_GENERATOR_COOKIE_NAME, "", expiredOpts);
}
