import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { Resend } from 'resend';

const AUTH_SECRET = process.env.AUTH_SECRET || process.env.JWT_SECRET || 'rhythm-somatic-secret-key-2026';

export function generateOtp(): string {
  // Generate cryptographically secure 6-digit OTP
  return crypto.randomInt(100000, 1000000).toString();
}

export function createVerificationToken(email: string, otp: string, ttlMs = 10 * 60 * 1000): string {
  const cleanEmail = email.trim().toLowerCase();
  const expiresAt = Date.now() + ttlMs;
  const payload = `${cleanEmail}:${otp}:${expiresAt}`;
  const signature = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('hex');
  return `${expiresAt}.${signature}`;
}

export function verifyOtpToken(email: string, enteredOtp: string, token: string): { valid: boolean; error?: string } {
  if (!email || !enteredOtp || !token) {
    return { valid: false, error: 'Email, verification code, and token are required' };
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    return { valid: false, error: 'Invalid verification token format' };
  }

  const [expiresAtStr, signature] = parts;
  const expiresAt = parseInt(expiresAtStr, 10);

  if (isNaN(expiresAt) || Date.now() > expiresAt) {
    return { valid: false, error: 'Verification code has expired. Please request a new one.' };
  }

  const cleanEmail = email.trim().toLowerCase();
  const cleanOtp = enteredOtp.trim();
  const payload = `${cleanEmail}:${cleanOtp}:${expiresAtStr}`;
  const expectedSignature = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('hex');

  const expectedBuffer = Buffer.from(expectedSignature, 'hex');
  const actualBuffer = Buffer.from(signature, 'hex');

  if (expectedBuffer.length !== actualBuffer.length || !crypto.timingSafeEqual(expectedBuffer, actualBuffer)) {
    return { valid: false, error: 'Incorrect verification code. Please check your inbox and try again.' };
  }

  return { valid: true };
}

function getEmailHtml(otp: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Your Rhythm Verification Code</title>
</head>
<body style="margin: 0; padding: 0; background-color: #FAF7F2; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #2C2420;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #FAF7F2; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" max-width="500" border="0" cellspacing="0" cellpadding="0" style="max-width: 500px; background-color: #F3EDE4; border: 1px solid #E6DDD3; border-radius: 24px; padding: 36px 28px; box-shadow: 0 4px 20px rgba(44, 36, 32, 0.05); text-align: center;">
          <tr>
            <td align="center">
              <div style="width: 54px; height: 54px; border-radius: 50%; background-color: rgba(200, 109, 81, 0.15); margin-bottom: 16px; display: inline-flex; align-items: center; justify-content: center;">
                <span style="font-size: 26px; line-height: 54px;">✨</span>
              </div>
              <h1 style="margin: 0 0 8px; font-size: 24px; font-weight: 700; color: #2C2420; letter-spacing: -0.5px;">Rhythm</h1>
              <p style="margin: 0 0 24px; font-size: 13px; color: #786B63;">Your somatic wellness & endometriosis sanctuary for dancers</p>
              
              <div style="background-color: #FAF7F2; border: 1px solid #E6DDD3; border-radius: 18px; padding: 24px 16px; margin-bottom: 24px;">
                <p style="margin: 0 0 12px; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px; color: #786B63;">Your One-Time Verification Code</p>
                <div style="font-family: 'Courier New', Courier, monospace; font-size: 34px; font-weight: 700; letter-spacing: 8px; color: #C86D51; padding: 8px 0;">
                  ${otp}
                </div>
                <p style="margin: 12px 0 0; font-size: 12px; color: #786B63;">Valid for 10 minutes</p>
              </div>

              <p style="margin: 0 0 16px; font-size: 13px; line-height: 1.6; color: #554A43; text-align: left;">
                Enter this 6-digit code on the Rhythm sign-in screen to access your personalized somatic journal. If you didn't request this verification code, you can safely ignore this email.
              </p>

              <hr style="border: none; border-top: 1px solid #E6DDD3; margin: 24px 0;" />

              <p style="margin: 0; font-size: 11px; color: #9E928A; line-height: 1.5;">
                Protected by Rhythm Somatic Journal. Keep your code private. Never share it with anyone.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

export async function sendOtpEmail(email: string, otp: string): Promise<{ success: boolean; info?: any }> {
  const cleanEmail = email.trim().toLowerCase();
  const subject = `Your Rhythm Verification Code: ${otp}`;
  const html = getEmailHtml(otp);
  const text = `Your Rhythm verification code is: ${otp}\n\nThis code is valid for 10 minutes. If you did not request this, please ignore this email.`;

  // 1. Try Resend if RESEND_API_KEY is configured
  if (process.env.RESEND_API_KEY) {
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const fromEmail = process.env.EMAIL_FROM || 'Rhythm Journal <onboarding@resend.dev>';
      const res = await resend.emails.send({
        from: fromEmail,
        to: [cleanEmail],
        subject,
        html,
        text,
      });
      if (res.error) {
        throw new Error(res.error.message);
      }
      return { success: true, info: res };
    } catch (err: any) {
      console.error('[Mailer Resend Error]:', err.message);
      // Fall through to SMTP if available
    }
  }

  // 2. Try SMTP if SMTP credentials or Gmail credentials configured
  const smtpHost = process.env.SMTP_HOST || (process.env.GMAIL_USER ? 'smtp.gmail.com' : '');
  const smtpUser = process.env.SMTP_USER || process.env.GMAIL_USER;
  const smtpPass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD;

  if (smtpHost && smtpUser && smtpPass) {
    const port = Number(process.env.SMTP_PORT) || 587;
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: port,
      secure: port === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || `"Rhythm Journal" <${smtpUser}>`,
      to: cleanEmail,
      subject,
      text,
      html,
    });
    return { success: true, info };
  }

  // 3. In development / preview, if no SMTP is configured, attempt Ethereal test account or throw clear guidance
  try {
    const testAccount = await nodemailer.createTestAccount();
    const testTransporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });

    const info = await testTransporter.sendMail({
      from: '"Rhythm Journal" <auth@rhythm.app>',
      to: cleanEmail,
      subject,
      text,
      html,
    });

    const previewUrl = nodemailer.getTestMessageUrl(info);
    console.log(`[Rhythm Mailer Dev Fallback] OTP for ${cleanEmail} sent via test transport. View email preview: ${previewUrl}`);
    return { success: true, info: { previewUrl } };
  } catch (err: any) {
    console.error('[Rhythm Mailer] Failed to initialize test mailer:', err.message);
    throw new Error(
      'Email service is not configured. Please set RESEND_API_KEY or SMTP_USER and SMTP_PASS (e.g. Gmail App Password) in your deployment environment variables.'
    );
  }
}
