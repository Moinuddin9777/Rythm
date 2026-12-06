import { GoogleGenAI } from '@google/genai';

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { historyLogs, userProfile } = req.body || {};

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY || process.env.API_KEY || '',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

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

    return res.status(200).json({ text: response.text || 'No pattern observations generated.' });
  } catch (error: any) {
    console.error('Patterns error:', error);
    return res.status(500).json({ error: error.message || 'Failed to generate patterns' });
  }
}
