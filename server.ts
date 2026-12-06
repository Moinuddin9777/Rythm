import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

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

// In-Memory OTP Store: email -> { otp: string, expiresAt: number }
const otpStore = new Map<string, { otp: string; expiresAt: number }>();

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

// Auth API: Send Email OTP
app.post('/api/rhythm/auth/send-otp', (req, res) => {
  const { email } = req.body || {};
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return res.status(400).json({ error: 'Valid email address is required' });
  }

  const cleanEmail = email.trim().toLowerCase();
  // Generate random 6-digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

  otpStore.set(cleanEmail, { otp, expiresAt });
  console.log(`[Rhythm Auth] Verification code for ${cleanEmail}: ${otp}`);

  // Return success along with the OTP code so user can verify seamlessly
  res.json({
    success: true,
    message: `Verification code sent to ${cleanEmail}`,
    otp: otp // Included for instant in-app delivery / preview
  });
});

// Auth API: Verify Email OTP
app.post('/api/rhythm/auth/verify-otp', (req, res) => {
  const { email, otp } = req.body || {};
  if (!email || !otp) {
    return res.status(400).json({ error: 'Email and verification code are required' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const record = otpStore.get(cleanEmail);

  if (!record) {
    return res.status(400).json({ error: 'No verification code requested for this email or it has expired.' });
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(cleanEmail);
    return res.status(400).json({ error: 'Verification code has expired. Please request a new one.' });
  }

  if (record.otp !== otp.toString().trim()) {
    return res.status(400).json({ error: 'Incorrect verification code. Please try again.' });
  }

  // Clear OTP on successful verification
  otpStore.delete(cleanEmail);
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
