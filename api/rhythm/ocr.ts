import { GoogleGenAI } from '@google/genai';

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { image, mimeType } = req.body || {};

    if (!image) {
      return res.status(400).json({ error: 'Image required' });
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY || process.env.API_KEY || '',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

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

    return res.status(200).json({ text: response.text || 'Transcribed journal successfully.' });
  } catch (error: any) {
    console.error('OCR error:', error);
    return res.status(500).json({ error: error.message || 'OCR failed' });
  }
}
