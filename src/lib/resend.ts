import "server-only";
import { Resend } from "resend";
import ApiError from "@/lib/api-error";

let resendClient: Resend | null = null;

function getResendClient(): { resend: Resend; from: string } {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();

  if (!apiKey || !from) {
    throw new ApiError(500, "Email service is not configured");
  }

  if (!resendClient) {
    resendClient = new Resend(apiKey);
  }

  return { resend: resendClient, from };
}

export async function sendPasswordResetEmail(params: {
  to: string;
  name?: string;
  token: string;
  expiresInMinutes: number;
}): Promise<void> {
  const { resend, from } = getResendClient();
  const appUrl = process.env.APP_URL?.trim().replace(/\/+$/, "");
  if (!appUrl) {
    throw new ApiError(500, "APP_URL is not configured");
  }

  const recipientName = params.name?.trim() || "there";
  const resetUrl = `${appUrl}/reset-password?token=${encodeURIComponent(params.token)}`;

  const { error } = await resend.emails.send({
    from,
    to: params.to,
    subject: "Reset your Ecommerce password",
    text: `Hi ${recipientName},\n\nWe received a request to reset your Ecommerce account password.\n\nReset your password: ${resetUrl}\n\nThis link expires in ${params.expiresInMinutes} minutes and can only be used once. If you didn't request this, you can safely ignore this email.`,
    html: `
      <!DOCTYPE html>
      <html lang="en">
        <body style="margin: 0; padding: 0; background-color: #f4f4f7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #18181b;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f4f7; padding: 40px 16px;">
            <tr>
              <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 560px; background-color: #ffffff; border: 1px solid #e4e4e7; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(15, 23, 42, 0.06);">
                  <tr>
                    <td style="height: 4px; background-color: #4f46e5; font-size: 0; line-height: 0;">&nbsp;</td>
                  </tr>
                  <tr>
                    <td style="padding: 28px 32px 0;">
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                        <tr>
                          <td style="vertical-align: middle;">
                            <span style="display: inline-block; width: 32px; height: 32px; line-height: 32px; text-align: center; border-radius: 9px; background-color: #4f46e5; color: #ffffff; font-weight: 800; font-size: 16px; vertical-align: middle;">E</span>
                            <span style="display: inline-block; margin-left: 10px; font-size: 18px; font-weight: 800; letter-spacing: -0.02em; color: #09090b; vertical-align: middle;">Ecommerce</span>
                          </td>
                          <td align="right" style="vertical-align: middle;">
                            <span style="display: inline-block; padding: 4px 10px; border-radius: 999px; background-color: #eef2ff; color: #4338ca; font-size: 11px; font-weight: 600; letter-spacing: 0.02em;">Account Security</span>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 28px 32px 32px;">
                      <h1 style="margin: 0 0 12px; font-size: 24px; line-height: 1.3; font-weight: 800; letter-spacing: -0.02em; color: #09090b;">
                        Reset your password
                      </h1>
                      <p style="margin: 0 0 24px; font-size: 15px; line-height: 1.65; color: #52525b;">
                        Hi <strong style="color: #18181b;">${recipientName}</strong>, we received a request to reset the password for your Ecommerce account. Click the button below to choose a new password.
                      </p>
                      <table role="presentation" cellspacing="0" cellpadding="0" style="margin: 0 0 24px;">
                        <tr>
                          <td style="border-radius: 11px; background-color: #4f46e5;">
                            <a href="${resetUrl}" style="display: inline-block; padding: 14px 28px; font-size: 14px; font-weight: 600; color: #ffffff; text-decoration: none; border-radius: 11px;">
                              Reset Password &rarr;
                            </a>
                          </td>
                        </tr>
                      </table>
                      <div style="margin: 0 0 24px; padding: 12px 16px; border-radius: 10px; background-color: #f8fafc; border: 1px solid #e2e8f0; font-size: 13px; line-height: 1.5; color: #475569;">
                        This link expires in <strong style="color: #0f172a;">${params.expiresInMinutes} minutes</strong> and can only be used once.
                      </div>
                      <p style="margin: 0 0 8px; font-size: 12px; font-weight: 600; color: #71717a;">
                        Or copy and paste this link into your browser:
                      </p>
                      <div style="padding: 12px 14px; border-radius: 10px; background-color: #f4f4f5; border: 1px solid #e4e4e7; font-size: 12px; line-height: 1.5; word-break: break-all;">
                        <a href="${resetUrl}" style="color: #4f46e5; text-decoration: none;">${resetUrl}</a>
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 20px 32px; background-color: #fafafa; border-top: 1px solid #e4e4e7;">
                      <p style="margin: 0 0 6px; font-size: 12px; line-height: 1.6; color: #71717a;">
                        Didn&apos;t request a password reset? You can safely ignore this email &mdash; your password won&apos;t change.
                      </p>
                      <p style="margin: 0; font-size: 11px; color: #a1a1aa;">
                        &copy; 2026 Ecommerce. All rights reserved.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `,
  });

  if (error) {
    console.error("Resend email send failed:", error);
    throw new ApiError(502, "Unable to send password reset email. Please try again later.");
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendMfaOtpEmail(params: {
  to: string;
  name?: string;
  otp: string;
  expiresInMinutes: number;
  purpose: "login" | "setup";
}): Promise<void> {
  const { resend, from } = getResendClient();
  const recipientName = params.name?.trim() || "there";
  const safeName = escapeHtml(recipientName);
  const safeOtp = escapeHtml(params.otp);
  const isSetup = params.purpose === "setup";

  const subject = isSetup
    ? "Verify your email to enable Two-Factor Authentication"
    : "Your Ecommerce sign-in verification code";
  const title = isSetup
    ? "Confirm Two-Factor Authentication"
    : "Verify your sign-in";
  const introText = isSetup
    ? `Hi <strong style="color: #18181b;">${safeName}</strong>, enter the 6-digit verification code below in your Security settings to finish enabling Email Two-Factor Authentication.`
    : `Hi <strong style="color: #18181b;">${safeName}</strong>, use the 6-digit verification code below to complete signing in to your Ecommerce account.`;
  const footerNote = isSetup
    ? "Didn&apos;t try to enable Two-Factor Authentication? You can safely ignore this email and consider changing your password."
    : "Didn&apos;t try to sign in? Someone may know your password &mdash; please change your password immediately.";

  const { error } = await resend.emails.send({
    from,
    to: params.to,
    subject,
    text: `Hi ${recipientName},\n\nYour Ecommerce verification code is: ${params.otp}\n\nThis code expires in ${params.expiresInMinutes} minutes and can only be used once. Never share this code with anyone.`,
    html: `
      <!DOCTYPE html>
      <html lang="en">
        <body style="margin: 0; padding: 0; background-color: #f4f4f7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #18181b;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f4f7; padding: 40px 16px;">
            <tr>
              <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 560px; background-color: #ffffff; border: 1px solid #e4e4e7; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(15, 23, 42, 0.06);">
                  <tr>
                    <td style="height: 4px; background-color: #4f46e5; font-size: 0; line-height: 0;">&nbsp;</td>
                  </tr>
                  <tr>
                    <td style="padding: 28px 32px 0;">
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                        <tr>
                          <td style="vertical-align: middle;">
                            <span style="display: inline-block; width: 32px; height: 32px; line-height: 32px; text-align: center; border-radius: 9px; background-color: #4f46e5; color: #ffffff; font-weight: 800; font-size: 16px; vertical-align: middle;">E</span>
                            <span style="display: inline-block; margin-left: 10px; font-size: 18px; font-weight: 800; letter-spacing: -0.02em; color: #09090b; vertical-align: middle;">Ecommerce</span>
                          </td>
                          <td align="right" style="vertical-align: middle;">
                            <span style="display: inline-block; padding: 4px 10px; border-radius: 999px; background-color: #eef2ff; color: #4338ca; font-size: 11px; font-weight: 600; letter-spacing: 0.02em;">Two-Factor Verification</span>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 28px 32px 32px;">
                      <h1 style="margin: 0 0 12px; font-size: 24px; line-height: 1.3; font-weight: 800; letter-spacing: -0.02em; color: #09090b;">
                        ${title}
                      </h1>
                      <p style="margin: 0 0 24px; font-size: 15px; line-height: 1.65; color: #52525b;">
                        ${introText}
                      </p>
                      <div style="margin: 0 0 24px; padding: 20px 24px; border-radius: 14px; background-color: #eef2ff; border: 1px solid #c7d2fe; text-align: center;">
                        <p style="margin: 0 0 8px; font-size: 11px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #4338ca;">
                          One-Time Verification Code
                        </p>
                        <p style="margin: 0; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 32px; font-weight: 800; letter-spacing: 0.28em; color: #1e1b4b;">
                          ${safeOtp}
                        </p>
                      </div>
                      <div style="margin: 0; padding: 12px 16px; border-radius: 10px; background-color: #f8fafc; border: 1px solid #e2e8f0; font-size: 13px; line-height: 1.5; color: #475569;">
                        This code expires in <strong style="color: #0f172a;">${params.expiresInMinutes} minutes</strong> and can only be used once. Never share this code with anyone.
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 20px 32px; background-color: #fafafa; border-top: 1px solid #e4e4e7;">
                      <p style="margin: 0 0 6px; font-size: 12px; line-height: 1.6; color: #71717a;">
                        ${footerNote}
                      </p>
                      <p style="margin: 0; font-size: 11px; color: #a1a1aa;">
                        &copy; 2026 Ecommerce. All rights reserved.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `,
  });

  if (error) {
    console.error("Resend MFA email send failed:", error);
    throw new ApiError(
      502,
      "Unable to send verification code email. Please try again later."
    );
  }
}
