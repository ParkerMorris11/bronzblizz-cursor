import { Resend } from "resend";
import twilio from "twilio";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

const twilioClient =
  process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN
    ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
    : null;

export async function sendEmailMessage(params: {
  to: string;
  subject: string;
  body: string;
}) {
  if (!resend || !process.env.RESEND_FROM_EMAIL) {
    return { providerId: null, skipped: true };
  }

  const response = await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL,
    to: params.to,
    subject: params.subject,
    text: params.body,
  });
  return { providerId: response.data?.id ?? null, skipped: false };
}

export async function sendSmsMessage(params: { to: string; body: string }) {
  if (!twilioClient || !process.env.TWILIO_FROM_NUMBER) {
    return { providerId: null, skipped: true };
  }

  const response = await twilioClient.messages.create({
    to: params.to,
    from: process.env.TWILIO_FROM_NUMBER,
    body: params.body,
  });
  return { providerId: response.sid, skipped: false };
}
