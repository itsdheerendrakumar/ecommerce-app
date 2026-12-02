import "server-only";

import { cookies } from "next/headers";
import { OAuth2Client } from "google-auth-library";
import { connectDb } from "@/lib/db";
import User from "@/models/user.model";
import ApiError from "@/lib/api-error";
import { generateJwtToken } from "@/lib/jsonwebtoken";
import type { GoogleCompleteSignupPayload } from "@/lib/validations/auth";

function getGoogleOAuthClient() {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    throw new ApiError(500, "Google OAuth credentials are not configured");
  }

  return {
    clientId,
    oAuth2Client: new OAuth2Client(clientId, clientSecret, "postmessage"),
  };
}

async function verifyGoogleIdToken(
  oAuth2Client: OAuth2Client,
  idToken: string,
  clientId: string
) {
  let ticket;
  try {
    ticket = await oAuth2Client.verifyIdToken({
      idToken,
      audience: clientId,
    });
  } catch (error) {
    console.error("Google ID token verification failed:", error);
    throw new ApiError(401, "Invalid or expired Google token. Please try again.");
  }

  const payload = ticket.getPayload();
  if (!payload || !payload.sub || !payload.email) {
    throw new ApiError(400, "Unable to retrieve Google account details");
  }

  if (!payload.email_verified) {
    throw new ApiError(403, "Your Google email address is not verified");
  }

  return {
    googleId: payload.sub,
    email: payload.email.trim().toLowerCase(),
    name: payload.name?.trim() || "",
    picture: payload.picture?.trim() || "",
  };
}

async function issueSessionCookies(
  user: { _id: unknown; role?: string },
  rememberMe?: boolean
) {
  const access_token = generateJwtToken(
    { _id: user._id, role: user.role },
    "accessToken"
  );
  const refresh_token = generateJwtToken(
    { _id: user._id, role: user.role },
    "refreshToken",
    rememberMe
  );
  const cookieStore = await cookies();
  const mode = process.env.MODE;
  cookieStore.set({ name: "access_token", value: access_token, httpOnly: mode !== "dev" });
  cookieStore.set({ name: "refresh_token", value: refresh_token, httpOnly: mode !== "dev" });
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function sanitizeUser(user: {
  _id: unknown;
  name?: string;
  email: string;
  role: string;
  profile_picture?: string;
  dob?: Date;
  phone?: string;
  createdAt?: Date;
  updatedAt?: Date;
}) {
  return {
    _id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    profile_picture: user.profile_picture,
    dob: user.dob,
    phone: user.phone,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function authenticateWithGoogleCode(params: {
  code: string;
  rememberMe?: boolean;
}) {
  const { clientId, oAuth2Client } = getGoogleOAuthClient();

  let idToken: string | null | undefined;
  try {
    const { tokens } = await oAuth2Client.getToken(params.code);
    idToken = tokens.id_token;
  } catch (error) {
    console.error("Google OAuth code exchange failed:", error);
    throw new ApiError(
      401,
      "Failed to verify Google authorization code. Please try again."
    );
  }

  if (!idToken) {
    throw new ApiError(401, "Google did not return an identity token");
  }

  const googleUser = await verifyGoogleIdToken(oAuth2Client, idToken, clientId);

  await connectDb();
  const existingUser = await User.findOne({
    $or: [
      { googleId: googleUser.googleId },
      { email: googleUser.email },
      { email: { $regex: new RegExp(`^${escapeRegExp(googleUser.email)}$`, "i") } },
    ],
  });

  if (existingUser) {
    if (existingUser.is_active === false) {
      throw new ApiError(
        403,
        "Your account has been deactivated. Please contact support."
      );
    }

    let shouldSave = false;
    if (!existingUser.googleId) {
      existingUser.googleId = googleUser.googleId;
      shouldSave = true;
    }
    if (!existingUser.profile_picture && googleUser.picture) {
      existingUser.profile_picture = googleUser.picture;
      shouldSave = true;
    }
    if (!existingUser.name && googleUser.name) {
      existingUser.name = googleUser.name;
      shouldSave = true;
    }
    if (shouldSave) {
      await existingUser.save();
    }

    await issueSessionCookies(
      { _id: existingUser._id, role: existingUser.role },
      params.rememberMe
    );

    return {
      status: "authenticated" as const,
      user: sanitizeUser(existingUser),
    };
  }

  return {
    status: "needs_profile" as const,
    idToken,
    rememberMe: Boolean(params.rememberMe),
    profile: {
      name: googleUser.name,
      email: googleUser.email,
      picture: googleUser.picture || undefined,
    },
  };
}

export async function completeGoogleSignup(payload: GoogleCompleteSignupPayload) {
  const { clientId, oAuth2Client } = getGoogleOAuthClient();
  const googleUser = await verifyGoogleIdToken(
    oAuth2Client,
    payload.idToken,
    clientId
  );

  await connectDb();
  const existingUser = await User.findOne({
    $or: [
      { googleId: googleUser.googleId },
      { email: googleUser.email },
      { email: { $regex: new RegExp(`^${escapeRegExp(googleUser.email)}$`, "i") } },
    ],
  });

  if (existingUser) {
    throw new ApiError(
      409,
      "An account with this email already exists. Please sign in instead."
    );
  }

  const user = await User.create({
    name: payload.name.trim(),
    email: googleUser.email,
    phone: payload.mobile.trim(),
    dob: new Date(payload.dob),
    profile_picture: googleUser.picture || undefined,
    googleId: googleUser.googleId,
    role: "customer",
    is_active: true,
  });

  await issueSessionCookies(
    { _id: user._id, role: user.role },
    payload.rememberMe
  );

  return {
    status: "authenticated" as const,
    user: sanitizeUser(user),
  };
}
