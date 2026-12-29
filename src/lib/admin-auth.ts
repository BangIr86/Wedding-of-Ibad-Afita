import crypto from "crypto";
import type { NextRequest, NextResponse } from "next/server";

export type AdminRole = "super" | "groom" | "bride";

export const ADMIN_COOKIE_NAME = "admin_session";
export const LEGACY_GENERATOR_COOKIE_NAME = "generator_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

interface ConfiguredPins {
  superPin: string | null;
  groomPin: string | null;
  bridePin: string | null;
}

export function getConfiguredPins(): ConfiguredPins {
  const superPin =
    process.env.ADMIN_PIN?.trim() || process.env.GENERATOR_PIN?.trim() || null;
  const groomPin = process.env.ADMIN_GROOM_PIN?.trim() || null;
  const bridePin = process.env.ADMIN_BRIDE_PIN?.trim() || null;
  return { superPin, groomPin, bridePin };
}

export function hasAnyConfiguredPin(): boolean {
  const { superPin, groomPin, bridePin } = getConfiguredPins();
  return Boolean(superPin || groomPin || bridePin);
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

export function safePinCompare(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Buffer(a), sha256Buffer(b));
}

function getSigningSecret(): string {
  const { superPin, groomPin, bridePin } = getConfiguredPins();
  return `wedding-admin-v2:${superPin ?? ""}:${groomPin ?? ""}:${bridePin ?? ""}`;
}

/**
 * Verifies submitted PIN and resolves the matching role.
 * Order: super -> groom -> bride.
 */
export function resolvePinRole(submittedPin: string): AdminRole | null {
  const { superPin, groomPin, bridePin } = getConfiguredPins();
  if (superPin && safePinCompare(submittedPin, superPin)) return "super";
  if (groomPin && safePinCompare(submittedPin, groomPin)) return "groom";
  if (bridePin && safePinCompare(submittedPin, bridePin)) return "bride";
  return null;
}

export function signRoleSession(role: AdminRole, expiresAt: number): string {
  const payload = `${role}:${expiresAt}`;
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

function verifyLegacyToken(token: string, superPin: string | null): boolean {
  if (!superPin) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [expiresRaw, sig] = parts;
  if (!expiresRaw || !sig) return false;
  const expiresAt = Number(expiresRaw);
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) return false;

  const expectedSig = crypto
    .createHmac("sha256", `wedding-admin:${superPin}`)
    .update(expiresRaw)
    .digest("hex");
  return safePinCompare(sig, expectedSig);
}

export function verifyRoleSessionToken(
  token: string | undefined
): AdminRole | null {
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  if (payload.includes(":")) {
    const [roleRaw, expiresRaw] = payload.split(":");
    if (roleRaw !== "super" && roleRaw !== "groom" && roleRaw !== "bride") {
      return null;
    }
    const expiresAt = Number(expiresRaw);
    if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) {
      return null;
    }
    const expectedToken = signRoleSession(roleRaw, expiresAt);
    return safePinCompare(token, expectedToken) ? roleRaw : null;
  }

  // Backward compatibility with previous single-PIN super cookie
  const { superPin } = getConfiguredPins();
  return verifyLegacyToken(token, superPin) ? "super" : null;
}

export function getAdminRole(request: NextRequest): AdminRole | null {
  if (!hasAnyConfiguredPin()) return null;

  const adminToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const roleFromAdmin = verifyRoleSessionToken(adminToken);
  if (roleFromAdmin) return roleFromAdmin;

  const legacyToken = request.cookies.get(LEGACY_GENERATOR_COOKIE_NAME)?.value;
  return verifyRoleSessionToken(legacyToken);
}

export function isAdminAuthenticated(request: NextRequest): boolean {
  return getAdminRole(request) !== null;
}

export function attachAdminSessionCookie(
  response: NextResponse,
  role: AdminRole
): void {
  const expiresAt = Date.now() + SESSION_TTL_SECONDS * 1000;
  const token = signRoleSession(role, expiresAt);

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
