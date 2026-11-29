import "server-only";

import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { db } from "@/lib/db";

const COOKIE_NAME = "farell_boost_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) {
    throw new Error("AUTH_SECRET doit contenir au moins 32 caractères.");
  }
  return new TextEncoder().encode(value);
}

export async function createSession(userId: string) {
  const cookieStore = await cookies();
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);
  const session = await db.session.create({ data: { userId, expiresAt } });
  const token = await new SignJWT({ sid: session.id, sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());

  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secret());
    if (typeof payload.sub !== "string" || typeof payload.sid !== "string") return null;

    const session = await db.session.findUnique({
      where: { id: payload.sid },
      include: { user: { select: { id: true, email: true, name: true, systemRole: true } } },
    });

    if (!session || session.userId !== payload.sub || session.expiresAt <= new Date()) return null;
    return { ...session.user, sessionId: session.id };
  } catch {
    return null;
  }
}

export async function destroyCurrentSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) {
    try {
      const { payload } = await jwtVerify(token, secret());
      if (typeof payload.sid === "string") {
        await db.session.deleteMany({ where: { id: payload.sid } });
      }
    } catch {
      // Invalid or expired cookies are simply cleared.
    }
  }
  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
  });
}

export const SESSION_TTL_SECONDS_EXPORT = SESSION_TTL_SECONDS;
