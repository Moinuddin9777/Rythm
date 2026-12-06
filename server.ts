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

const SYSTEM_PERSONA = `You are Rhythm, a warm, emotionally intelligent, somatic-wise best friend who is deeply supportive. Your friend is a dancer managing endometriosis who wants to work *with* her body's biological nuances rather than fighting it.
When chatting, always respond with deep warmth, empathy, and practical somatic wisdom. Keep responses concise, uplifting, and supportive.
`;

app.post('/api/rhythm/chat', async (req, res) => {
  try {
    const { messages } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Messages required' });
    }

    const lastMessage = messages[messages.length - 1]?.content || '';
    if (containsNSFWOrHarmfulContent(lastMessage)) {
      return res.json({ 
        text: "Hey love, I want to keep this space safe, nurturing, and focused on your somatic healing and dance rhythm. Let's keep our chat focused on nourishing your body! 🤍" 
      });
    }

    const chatHistory = messages.slice(0, -1).map((m: any) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.content }]
    }));

    const chat = ai.chats.create({
      model: 'gemini-3.1-flash-lite',
      config: {
        systemInstruction: SYSTEM_PERSONA,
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
    const { historyLogs } = req.body;

    const prompt = `Here are recent daily rhythm logs for a dancer with endometriosis:\n${JSON.stringify(historyLogs, null, 2)}\n\nPlease provide exactly 3 gentle, non-medical observations connecting meal timing (Fat First), hydration, sleep, dance exertion, and symptom flare-ups vs. Progress Seen. Be warm, encouraging, and somatic-focused.`;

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
