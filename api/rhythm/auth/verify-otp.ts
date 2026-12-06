import { verifyOtpToken } from './emailService';

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { email, otp, token } = req.body || {};

  if (!email || !otp) {
    return res.status(400).json({ error: 'Email and 6-digit verification code are required.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const cleanOtp = otp.toString().trim();

  // Validate OTP using cryptographic signature
  const result = verifyOtpToken(cleanEmail, cleanOtp, token);

  if (!result.valid) {
    return res.status(400).json({ error: result.error || 'Incorrect verification code.' });
  }

  return res.status(200).json({
    success: true,
    email: cleanEmail
  });
}
