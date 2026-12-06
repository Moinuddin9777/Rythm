import { generateOtp, createVerificationToken, sendOtpEmail } from './emailService';

// Optional in-memory rate limiting map: email -> lastSentTimestamp
const rateLimitMap = new Map<string, number>();

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { email } = req.body || {};
  if (!email || typeof email !== 'string' || !email.includes('@') || !email.includes('.')) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const cleanEmail = email.trim().toLowerCase();

  // Rate limit: 60 seconds per email
  const lastSent = rateLimitMap.get(cleanEmail);
  const now = Date.now();
  if (lastSent && now - lastSent < 60000) {
    const waitSecs = Math.ceil((60000 - (now - lastSent)) / 1000);
    return res.status(429).json({
      error: `Please wait ${waitSecs} seconds before requesting another verification code.`
    });
  }

  try {
    const otp = generateOtp();
    const token = createVerificationToken(cleanEmail, otp);

    // Send real email to recipient
    await sendOtpEmail(cleanEmail, otp);
    rateLimitMap.set(cleanEmail, now);

    // Never return the OTP to the client! Only return the signed stateless token and success message.
    return res.status(200).json({
      success: true,
      message: `A 6-digit verification code has been sent to ${cleanEmail}. Please check your inbox.`,
      token
    });
  } catch (error: any) {
    console.error('[Send OTP Error]:', error);
    return res.status(500).json({
      error: error.message || 'Failed to dispatch verification email. Please try again later.'
    });
  }
}
