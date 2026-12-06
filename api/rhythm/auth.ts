// Vercel Serverless Function for Email OTP
const otpStore = new Map<string, { otp: string; expiresAt: number }>();

export default async function handler(req: any, res: any) {
  const { action, email, otp } = req.body || {};

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const cleanEmail = email ? email.trim().toLowerCase() : '';

  if (action === 'send') {
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return res.status(400).json({ error: 'Valid email address is required' });
    }
    const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
    otpStore.set(cleanEmail, { otp: generatedOtp, expiresAt: Date.now() + 10 * 60 * 1000 });
    return res.status(200).json({
      success: true,
      message: `Verification code sent to ${cleanEmail}`,
      otp: generatedOtp
    });
  }

  if (action === 'verify') {
    if (!cleanEmail || !otp) {
      return res.status(400).json({ error: 'Email and verification code are required' });
    }
    const record = otpStore.get(cleanEmail);
    if (!record) {
      return res.status(400).json({ error: 'No verification code requested or it expired' });
    }
    if (Date.now() > record.expiresAt) {
      otpStore.delete(cleanEmail);
      return res.status(400).json({ error: 'Verification code has expired' });
    }
    if (record.otp !== otp.toString().trim()) {
      return res.status(400).json({ error: 'Incorrect verification code' });
    }
    otpStore.delete(cleanEmail);
    return res.status(200).json({ success: true, email: cleanEmail });
  }

  return res.status(400).json({ error: 'Invalid action' });
}
