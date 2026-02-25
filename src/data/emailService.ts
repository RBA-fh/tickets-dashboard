import emailjs from '@emailjs/browser';

/*
  ─────────────────────────────────────────────────────────
  EmailJS Configuration
  ─────────────────────────────────────────────────────────
  To make this work with your real email:
  1. Go to https://www.emailjs.com and create a free account
  2. Create a Service (Gmail / Outlook / etc.) → copy Service ID
  3. Create a Template with these variables:
       {{to_email}}  — recipient email
       {{otp_code}}  — 6-digit code
       {{app_name}}  — app name
  4. Copy your Template ID & Public Key
  5. Replace the values below with yours

  Default credentials below use a demo/test mode that shows
  the OTP on screen as fallback when EmailJS is not configured.
  ─────────────────────────────────────────────────────────
*/

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const env = (import.meta as any).env || {};
const EMAILJS_SERVICE_ID  = env.VITE_EMAILJS_SERVICE_ID  || '';
const EMAILJS_TEMPLATE_ID = env.VITE_EMAILJS_TEMPLATE_ID || '';
const EMAILJS_PUBLIC_KEY  = env.VITE_EMAILJS_PUBLIC_KEY  || '';

export interface SendOTPResult {
  success: boolean;
  error?: string;
  /** Only set in demo mode when EmailJS is not configured */
  demoOTP?: string;
}

export async function sendOTPEmail(toEmail: string, otpCode: string): Promise<SendOTPResult> {
  // If EmailJS is not configured → demo mode (show OTP in UI)
  if (!EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID || !EMAILJS_PUBLIC_KEY) {
    // Simulate a network delay
    await new Promise(r => setTimeout(r, 1200));
    return { success: true, demoOTP: otpCode };
  }

  try {
    await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ID,
      {
        to_email: toEmail,
        otp_code: otpCode,
        app_name:  'نظام إدارة المبيعات',
      },
      EMAILJS_PUBLIC_KEY,
    );
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, error: msg };
  }
}
