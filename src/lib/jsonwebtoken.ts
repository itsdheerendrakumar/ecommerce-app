import "server-only";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import ApiError from "@/lib/api-error";
const acessTokenExpiry = process.env.ACCESS_TOEKEN_EXPIRY
const refreshTokenExpiry = process.env.REFRESH_TOEKEN_EXPIRY
const jwtSecret = process.env.JWT_SECRET ?? ""

export function getRefreshTokenMaxAgeSeconds(rememberMe?: boolean): number | undefined {
    const expiry = rememberMe ? refreshTokenExpiry : "30m";
    if (!expiry) return undefined;

    const match = /^\s*(\d+(?:\.\d+)?)\s*(ms|milliseconds?|s|seconds?|m|minutes?|h|hours?|d|days?|w|weeks?|y|years?)?\s*$/i.exec(expiry);
    if (!match) return undefined;

    const amount = Number(match[1]);
    const unit = match[2]?.toLowerCase();
    const millisecondsPerUnit = !unit || unit === "ms" || unit.startsWith("millisecond")
        ? 1
        : unit === "s" || unit.startsWith("second")
          ? 1_000
          : unit === "m" || unit.startsWith("minute")
            ? 60_000
            : unit === "h" || unit.startsWith("hour")
              ? 3_600_000
              : unit === "d" || unit.startsWith("day")
                ? 86_400_000
                : unit === "w" || unit.startsWith("week")
                  ? 604_800_000
                  : 31_557_600_000;

    return Math.ceil((amount * millisecondsPerUnit) / 1_000);
}

export interface JwtUserPayload {
    _id: unknown;
    role?: string;
    [key: string]: unknown;
}

export interface DecodedTokenPayload extends jwt.JwtPayload {
    data: {
        _id: string;
        role?: string;
        [key: string]: unknown;
    };
}

export function generateJwtToken(payload: JwtUserPayload, type: "accessToken" | "refreshToken", rememberMe?: boolean): string {
    const token = jwt.sign({
        data: { _id: payload._id, role: payload.role }
    },
        jwtSecret,
        { expiresIn: (type === "accessToken" ? acessTokenExpiry : (rememberMe ? refreshTokenExpiry : "30m")) as jwt.SignOptions["expiresIn"] }
    )
    return token
}

export function verifyToken(token: string): DecodedTokenPayload | false {
    try {
        const decoded = jwt.verify(token, jwtSecret) as DecodedTokenPayload & {
            tokenType?: string;
        };
        if (decoded?.tokenType === "mfa_challenge" || !decoded?.data?._id) {
            return false;
        }
        return decoded
    } catch (_) {
        return false
    }
}

export type MfaChallengePurpose = "login" | "setup";

export interface MfaChallengeTokenPayload extends jwt.JwtPayload {
    sub: string;
    cid: string;
    purpose: MfaChallengePurpose;
    rememberMe?: boolean;
    tokenType: "mfa_challenge";
}

function getMfaTokenSecret(): string {
    const secret = process.env.JWT_SECRET?.trim() || jwtSecret;
    if (!secret) {
        throw new ApiError(500, "JWT_SECRET is not configured");
    }
    return crypto
        .createHmac("sha256", secret)
        .update("ecommerce-mfa-challenge-v1")
        .digest("hex");
}

export function signMfaChallengeToken(params: {
    userId: string;
    challengeId: string;
    purpose: MfaChallengePurpose;
    rememberMe?: boolean;
    expiresInSeconds: number;
}): string {
    return jwt.sign(
        {
            sub: params.userId,
            cid: params.challengeId,
            purpose: params.purpose,
            rememberMe: Boolean(params.rememberMe),
            tokenType: "mfa_challenge",
        },
        getMfaTokenSecret(),
        { expiresIn: params.expiresInSeconds }
    );
}

export function verifyMfaChallengeToken(
    token: string
): MfaChallengeTokenPayload | null {
    try {
        const decoded = jwt.verify(
            token,
            getMfaTokenSecret()
        ) as Partial<MfaChallengeTokenPayload>;

        if (
            !decoded ||
            decoded.tokenType !== "mfa_challenge" ||
            typeof decoded.sub !== "string" ||
            !decoded.sub ||
            typeof decoded.cid !== "string" ||
            !decoded.cid ||
            (decoded.purpose !== "login" && decoded.purpose !== "setup")
        ) {
            return null;
        }

        return decoded as MfaChallengeTokenPayload;
    } catch {
        return null;
    }
}
