import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { generateOtp, createVerificationToken, sendOtpEmail, verifyOtpToken } from './api/rhythm/auth/emailService.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '50mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || process.env.API_KEY || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Security & Moderation Filter for NSFW / Inappropriate Content
const containsNSFWOrHarmfulContent = (text: string): boolean => {
  if (!text) return false;
  const lower = text.toLowerCase();
  const bannedKeywords = [
    'nsfw', 'porn', 'explicit', 'nude', 'sex', 'violence', 'kill', 'suicide', 
    'abuse', 'weapon', 'hate', 'harass', 'gory', 'blood', 'self-harm'
  ];
  return bannedKeywords.some(word => lower.includes(word));
};

// Rate limiting map: email -> lastSentTimestamp
const otpRateLimitMap = new Map<string, number>();

// Auth API: Send Real Email OTP
app.post('/api/rhythm/auth/send-otp', async (req, res) => {
  const { email } = req.body || {};
  if (!email || typeof email !== 'string' || !email.includes('@') || !email.includes('.')) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const cleanEmail = email.trim().toLowerCase();

  // Rate limit: 60 seconds per email
  const lastSent = otpRateLimitMap.get(cleanEmail);
  const now = Date.now();
  if (lastSent && now - lastSent < 60000) {
    const waitSecs = Math.ceil((60000 - (now - lastSent)) / 1000);
    return res.status(429).json({
      error: `Please wait ${waitSecs} seconds before requesting another code.`
    });
  }

  try {
    const otp = generateOtp();
    const token = createVerificationToken(cleanEmail, otp);

    // Dispatch real email via Resend, SMTP, or configured mailer
    await sendOtpEmail(cleanEmail, otp);
    otpRateLimitMap.set(cleanEmail, now);

    console.log(`[Rhythm Auth] Real OTP dispatched to ${cleanEmail}`);

    // Return success WITHOUT exposing the OTP to the client
    res.json({
      success: true,
      message: `A 6-digit verification code has been sent to ${cleanEmail}. Please check your inbox.`,
      token
    });
  } catch (error: any) {
    console.error('[Rhythm Auth Error]:', error);
    res.status(500).json({
      error: error.message || 'Failed to dispatch verification email. Please check server email settings.'
    });
  }
});

// Auth API: Verify Email OTP
app.post('/api/rhythm/auth/verify-otp', (req, res) => {
  const { email, otp, token } = req.body || {};
  if (!email || !otp) {
    return res.status(400).json({ error: 'Email and verification code are required.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const cleanOtp = otp.toString().trim();

  const result = verifyOtpToken(cleanEmail, cleanOtp, token);

  if (!result.valid) {
    return res.status(400).json({ error: result.error || 'Incorrect verification code.' });
  }

  res.json({ success: true, email: cleanEmail });
});

// Chat Endpoint with Somatic Profile Context
app.post('/api/rhythm/chat', async (req, res) => {
  try {
    const { messages, userProfile } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Messages required' });
    }

    const lastMessage = messages[messages.length - 1]?.content || '';
    if (containsNSFWOrHarmfulContent(lastMessage)) {
      return res.json({ 
        text: "Hey love, I want to keep this space safe, nurturing, and focused on your somatic healing and dance rhythm. Let's keep our chat focused on nourishing your body! 🤍" 
      });
    }

    const profileContext = userProfile ? `
User Somatic Profile:
- Name: ${userProfile.name}
- Dance Discipline: ${userProfile.danceStyle || 'Dancer'}
- BMI: ${userProfile.bmi || 'Not specified'} (${userProfile.bmiCategory || 'Normal'})
- Height: ${userProfile.heightCm || ''} cm, Weight: ${userProfile.weightKg || ''} kg
- Endometriosis Profile & Symptoms: ${userProfile.endoProfile || 'General pelvic awareness and hormone rhythm'}
- Daily Water Goal: ${userProfile.waterGoalMl || 2000} ml
- Sleep Goal: ${userProfile.sleepGoalHours || 8} hours
- Nutritional & Somatic Focus: ${userProfile.dietaryFocus || 'Anti-inflammatory, fat-first stabilization'}
` : '';

    const systemInstruction = `You are Rhythm, a warm, emotionally intelligent, somatic-wise best friend who is deeply supportive. Your friend is a dancer managing endometriosis who wants to work *with* her body's biological nuances rather than fighting it.
${profileContext}
When chatting, always respond with deep warmth, empathy, and practical somatic wisdom tailored to her dance exertion, BMI, and endometriosis rhythm. Keep responses concise, uplifting, and supportive.`;

    const chatHistory = messages.slice(0, -1).map((m: any) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.content }]
    }));

    const chat = ai.chats.create({
      model: 'gemini-3.1-flash-lite',
      config: {
        systemInstruction: systemInstruction,
      },
      history: chatHistory
    });

    const response = await chat.sendMessage({ message: lastMessage });
    const text = response.text || '';

    res.json({ text });
  } catch (error: any) {
    console.error('Rhythm chat error:', error);
    res.status(500).json({ error: error.message || 'Internal server error' });
  }
});

app.post('/api/rhythm/ocr', async (req, res) => {
  try {
    const { image, mimeType } = req.body;

    if (!image) {
      return res.status(400).json({ error: 'Image required' });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType || 'image/jpeg',
              data: image
            }
          },
          {
            text: 'Please transcribe this handwritten notebook page and summarize the meals, water intake, sleep, somatic mood, issues, and progress seen. Ensure content is appropriate and family-friendly.'
          }
        ]
      }
    });

    res.json({ text: response.text || 'Transcribed journal successfully.' });
  } catch (error: any) {
    console.error('OCR error:', error);
    res.status(500).json({ error: error.message || 'OCR failed' });
  }
});

app.post('/api/rhythm/patterns', async (req, res) => {
  try {
    const { historyLogs, userProfile } = req.body;

    const profileContext = userProfile ? `
Dancer Profile:
- Name: ${userProfile.name}
- Dance Exertion: ${userProfile.danceStyle}
- BMI: ${userProfile.bmi} (${userProfile.bmiCategory})
- Endometriosis Focus: ${userProfile.endoProfile}
- Daily Water Target: ${userProfile.waterGoalMl} ml | Sleep Target: ${userProfile.sleepGoalHours} h
` : '';

    const prompt = `Here are recent daily rhythm logs for a dancer with endometriosis:
${profileContext}
Logs:
${JSON.stringify(historyLogs, null, 2)}

Please provide exactly 3 gentle, non-medical observations connecting meal timing (Fat First), hydration, sleep, dance exertion, and symptom flare-ups vs. Progress Seen. Be warm, encouraging, and somatic-focused.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: prompt,
      config: {
        systemInstruction: 'You are Rhythm, a warm somatic best friend analyzing journal patterns for a dancer with endometriosis.'
      }
    });

    res.json({ text: response.text || 'No pattern observations generated.' });
  } catch (error: any) {
    console.error('Patterns error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate patterns' });
  }
});

// Vite middleware setup
const isProduction = process.env.NODE_ENV === 'production';

if (!isProduction) {
  const vite = await createViteServer({
    server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' ? {} : false },
    appType: 'spa'
  });
  app.use(vite.middlewares);
} else {
  const distPath = path.resolve(__dirname, 'dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

const PORT = 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Rhythm app running on http://localhost:${PORT}`);
});
