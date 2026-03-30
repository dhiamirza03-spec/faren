import crypto from "node:crypto";

import { cookies } from "next/headers";

import { env, type UserRole } from "@/lib/env";

export type SessionUser = {
  id: number;
  nama: string;
  username: string;
  role: UserRole;
  idOutlet: number | null;
  outletNama?: string | null;
};

type SessionPayload = {
  user: SessionUser;
  expiresAt: number;
};

const SESSION_COOKIE = "faren_session";
const SESSION_DURATION_MS = 1000 * 60 * 60 * 8;

function sign(value: string) {
  return crypto.createHmac("sha256", env.sessionSecret).update(value).digest("hex");
}

function encode(payload: SessionPayload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = sign(body);
  return `${body}.${signature}`;
}

function decode(token: string): SessionPayload | null {
  const [body, signature] = token.split(".");

  if (!body || !signature) {
    return null;
  }

  const expected = sign(body);

  if (signature.length !== expected.length) {
    return null;
  }

  const isValid = crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));

  if (!isValid) {
    return null;
  }

  const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as SessionPayload;

  if (payload.expiresAt < Date.now()) {
    return null;
  }

  return payload;
}

export async function createSession(user: SessionUser) {
  const payload: SessionPayload = {
    user,
    expiresAt: Date.now() + SESSION_DURATION_MS,
  };

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, encode(payload), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(payload.expiresAt),
  });
}

export async function deleteSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSessionUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (!token) {
    return null;
  }

  const payload = decode(token);
  return payload?.user ?? null;
}

export const sessionCookieName = SESSION_COOKIE;
