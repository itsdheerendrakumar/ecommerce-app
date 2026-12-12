import "server-only";
import { cookies } from "next/headers";
import type { z } from "zod";
import ApiError from "@/lib/api-error";
import {
  generateJwtToken,
  getRefreshTokenMaxAgeSeconds,
} from "@/lib/jsonwebtoken";

export async function parseJsonBody<T>(
  request: Request,
  schema: z.ZodType<T>,
  fallbackMessage = "Invalid request payload"
): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError(400, "Invalid JSON request body");
  }

  if (!schema || typeof schema.safeParse !== "function") {
    throw new ApiError(500, "Validation schema is not configured");
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(
      400,
      parsed.error.issues[0]?.message || fallbackMessage
    );
  }

  return parsed.data;
}

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function buildCaseInsensitiveEmailQuery(normalizedEmail: string) {
  return {
    $or: [
      { email: normalizedEmail },
      { email: { $regex: new RegExp(`^${escapeRegExp(normalizedEmail)}$`, "i") } },
    ],
  };
}

export async function issueAuthSessionCookies(
  user: { _id: unknown; role?: string },
  rememberMe?: boolean
): Promise<void> {
  const accessToken = generateJwtToken(
    { _id: user._id, role: user.role },
    "accessToken"
  );
  const refreshToken = generateJwtToken(
    { _id: user._id, role: user.role },
    "refreshToken",
    rememberMe
  );

  const cookieStore = await cookies();
  const isDev = process.env.MODE === "dev";
  const cookieOptions = {
    httpOnly: !isDev,
    path: "/",
    sameSite: "lax" as const,
  };

  cookieStore.set({ name: "access_token", value: accessToken, ...cookieOptions });
  cookieStore.set({
    name: "refresh_token",
    value: refreshToken,
    ...cookieOptions,
    maxAge: getRefreshTokenMaxAgeSeconds(rememberMe),
  });
}

export async function clearAuthSessionCookies(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete("access_token");
  cookieStore.delete("refresh_token");
}
