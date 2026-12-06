import { GoogleGenAI } from '@google/genai';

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

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { messages, userProfile } = req.body || {};

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Messages required' });
    }

    const lastMessage = messages[messages.length - 1]?.content || '';
    if (containsNSFWOrHarmfulContent(lastMessage)) {
      return res.json({ 
        text: "Hey love, I want to keep this space safe, nurturing, and focused on your somatic healing and dance rhythm. Let's keep our chat focused on nourishing your body! 🤍" 
      });
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY || process.env.API_KEY || '',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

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

    return res.status(200).json({ text });
  } catch (error: any) {
    console.error('Rhythm chat error:', error);
    return res.status(500).json({ error: error.message || 'Internal server error' });
  }
}
