import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { socials } from "@/data/site";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_SEC = 900; // 15 minutes

interface ContactBody {
  name?: unknown;
  email?: unknown;
  subject?: unknown;
  message?: unknown;
  website?: unknown; // honeypot
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isConfiguredValue(val: string | undefined): val is string {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  const upper = trimmed.toUpperCase();
  return !upper.includes("PASTE_") && !upper.includes("TODO") && !upper.startsWith("YOUR_");
}

function getRecipientEmail(): string {
  const fromEnv = process.env.CONTACT_TO_EMAIL?.trim();
  if (isConfiguredValue(fromEnv)) return fromEnv;
  return socials.email.replace(/^mailto:/i, "").trim();
}

function getClientIp(request: NextRequest): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

async function checkContactRateLimit(ip: string): Promise<{ allowed: boolean }> {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!isConfiguredValue(url) || !isConfiguredValue(token) || ip === "unknown") {
    return { allowed: true };
  }

  const salt = process.env.STORY_SALT?.trim() || "msf-contact-rl";
  const ipHash = crypto
    .createHash("sha256")
    .update(`${salt}:${ip}`)
    .digest("hex")
    .slice(0, 24);
  const key = `contact:rl:${ipHash}`;

  try {
    const res = await fetch(`${url}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", key],
        ["EXPIRE", key, RATE_LIMIT_WINDOW_SEC, "NX"],
      ]),
      cache: "no-store",
    });

    if (!res.ok) return { allowed: true };
    const data = (await res.json()) as Array<{ result?: number }>;
    const count = Number(data?.[0]?.result ?? 0);
    return { allowed: count <= RATE_LIMIT_MAX };
  } catch {
    return { allowed: true };
  }
}

function hasEmailProviderConfigured(): boolean {
  if (isConfiguredValue(process.env.RESEND_API_KEY)) return true;
  if (isConfiguredValue(process.env.GMAIL_APP_PASSWORD)) return true;
  if (
    isConfiguredValue(process.env.SMTP_HOST) &&
    isConfiguredValue(process.env.SMTP_USER) &&
    isConfiguredValue(process.env.SMTP_PASS)
  ) {
    return true;
  }
  if (isConfiguredValue(process.env.WEB3FORMS_ACCESS_KEY)) return true;
  return false;
}

async function sendViaResend(params: {
  apiKey: string;
  toEmail: string;
  name: string;
  senderEmail: string;
  subject: string;
  message: string;
}) {
  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() || "Portfolio Contact <onboarding@resend.dev>";

  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;line-height:1.5;color:#14110F;">
      <p style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#6E685F;">New message from your portfolio</p>
      <h2 style="margin:6px 0 16px;">${escapeHtml(params.subject)}</h2>
      <p><strong>From:</strong> ${escapeHtml(params.name)} (${escapeHtml(params.senderEmail)})</p>
      <hr style="border:none;border-top:1px solid #E5DFD5;margin:16px 0;" />
      <p style="white-space:pre-wrap;">${escapeHtml(params.message)}</p>
    </div>
  `;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [params.toEmail],
      reply_to: params.senderEmail,
      subject: `[Portfolio] ${params.subject} — from ${params.name}`,
      text: `From: ${params.name} <${params.senderEmail}>\nSubject: ${params.subject}\n\n${params.message}`,
      html,
    }),
  });

  if (!response.ok) {
    throw new Error(`Resend failed (${response.status})`);
  }
}

async function sendViaNodemailer(params: {
  toEmail: string;
  name: string;
  senderEmail: string;
  subject: string;
  message: string;
}) {
  const gmailPass = process.env.GMAIL_APP_PASSWORD?.trim();
  const gmailUser = process.env.GMAIL_USER?.trim() || params.toEmail;

  const transporter = isConfiguredValue(gmailPass)
    ? nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: gmailUser,
          pass: gmailPass,
        },
      })
    : nodemailer.createTransport({
        host: process.env.SMTP_HOST?.trim(),
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT || 587) === 465,
        auth: {
          user: process.env.SMTP_USER?.trim(),
          pass: process.env.SMTP_PASS?.trim(),
        },
      });

  const authUser = isConfiguredValue(gmailPass)
    ? gmailUser
    : process.env.SMTP_USER?.trim() || params.toEmail;

  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;line-height:1.5;color:#14110F;">
      <p style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#6E685F;">New message from your portfolio</p>
      <h2 style="margin:6px 0 16px;">${escapeHtml(params.subject)}</h2>
      <p><strong>From:</strong> ${escapeHtml(params.name)} &lt;${escapeHtml(params.senderEmail)}&gt;</p>
      <hr style="border:none;border-top:1px solid #E5DFD5;margin:16px 0;" />
      <p style="white-space:pre-wrap;">${escapeHtml(params.message)}</p>
    </div>
  `;

  await transporter.sendMail({
    from: `"${params.name.replace(/"/g, "")} (via Portfolio)" <${authUser}>`,
    to: params.toEmail,
    replyTo: `${params.name.replace(/"/g, "")} <${params.senderEmail}>`,
    subject: `[Portfolio] ${params.subject} — from ${params.name}`,
    text: `From: ${params.name} <${params.senderEmail}>\nSubject: ${params.subject}\n\n${params.message}`,
    html,
  });
}

async function sendViaWeb3Forms(params: {
  accessKey: string;
  name: string;
  senderEmail: string;
  subject: string;
  message: string;
}) {
  const res = await fetch("https://api.web3forms.com/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      access_key: params.accessKey,
      name: params.name,
      email: params.senderEmail,
      subject: `[Portfolio] ${params.subject}`,
      message: params.message,
    }),
  });
  const body = (await res.json().catch(() => null)) as { success?: boolean } | null;
  if (!res.ok || !body?.success) {
    throw new Error(`Web3Forms failed (${res.status})`);
  }
}

export async function GET() {
  return NextResponse.json(
    { configured: hasEmailProviderConfigured() },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: NextRequest) {
  let raw: ContactBody;
  try {
    raw = (await request.json()) as ContactBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }

  // Honeypot check: discard quietly without sending
  if (typeof raw.website === "string" && raw.website.trim().length > 0) {
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const senderEmail = typeof raw.email === "string" ? raw.email.trim() : "";
  const subjectInput = typeof raw.subject === "string" ? raw.subject.trim() : "";
  const message = typeof raw.message === "string" ? raw.message.trim() : "";
  const subject = subjectInput || `Portfolio message from ${name || "a visitor"}`;

  if (name.length < 1 || name.length > 100) {
    return NextResponse.json(
      { ok: false, error: "Please enter your name (1–100 characters)." },
      { status: 400 }
    );
  }
  if (!EMAIL_REGEX.test(senderEmail) || senderEmail.length > 254) {
    return NextResponse.json(
      { ok: false, error: "Please enter a valid email address." },
      { status: 400 }
    );
  }
  if (subject.length > 160) {
    return NextResponse.json(
      { ok: false, error: "Subject must be 160 characters or fewer." },
      { status: 400 }
    );
  }
  if (message.length < 3 || message.length > 4000) {
    return NextResponse.json(
      { ok: false, error: "Message must be between 3 and 4000 characters." },
      { status: 400 }
    );
  }

  const ip = getClientIp(request);
  const rl = await checkContactRateLimit(ip);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "RATE_LIMITED",
        error: "Too many messages sent recently. Please try again in a few minutes.",
      },
      { status: 429 }
    );
  }

  if (!hasEmailProviderConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        code: "EMAIL_NOT_CONFIGURED",
        error:
          "Direct server delivery is not configured yet (missing GMAIL_APP_PASSWORD or RESEND_API_KEY).",
      },
      { status: 503 }
    );
  }

  const toEmail = getRecipientEmail();

  try {
    if (isConfiguredValue(process.env.RESEND_API_KEY)) {
      await sendViaResend({
        apiKey: process.env.RESEND_API_KEY.trim(),
        toEmail,
        name,
        senderEmail,
        subject,
        message,
      });
    } else if (
      isConfiguredValue(process.env.GMAIL_APP_PASSWORD) ||
      (isConfiguredValue(process.env.SMTP_HOST) &&
        isConfiguredValue(process.env.SMTP_USER) &&
        isConfiguredValue(process.env.SMTP_PASS))
    ) {
      await sendViaNodemailer({
        toEmail,
        name,
        senderEmail,
        subject,
        message,
      });
    } else if (isConfiguredValue(process.env.WEB3FORMS_ACCESS_KEY)) {
      await sendViaWeb3Forms({
        accessKey: process.env.WEB3FORMS_ACCESS_KEY.trim(),
        name,
        senderEmail,
        subject,
        message,
      });
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        code: "SEND_FAILED",
        error:
          "Could not send the email right now. Please try again or use your email app.",
      },
      { status: 502 }
    );
  }
}
