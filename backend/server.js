import { GoogleGenAI, Type } from '@google/genai';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const PORT = process.env.PORT || 3001;
const API_KEY = process.env.GEMINI_API_KEY;

if (!API_KEY) {
  console.warn('[WARNING] GEMINI_API_KEY is not set. API calls will fail.');
}

const ai = new GoogleGenAI({ apiKey: API_KEY || '' });

app.get('/', (_req, res) => {
  res.json({ ok: true, service: 'droidvoice-backend', version: '0.1.0' });
});

app.post('/api/advice', async (req, res) => {
  try {
    const { stepTitle = 'General', userQuery = '' } = req.body || {};

    if (!userQuery || typeof userQuery !== 'string') {
      return res.status(400).json({ ok: false, error: 'userQuery is required and must be a string' });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `Role: Elite Senior Android Architect. Context: DroidVoice. Milestone: "${stepTitle}". User Inquiry: "${userQuery}". Provide production-grade engineering advice.`,
      config: { thinkingConfig: { thinkingBudget: 3000 } }
    });

    return res.json({ ok: true, text: response.text });
  } catch (e) {
    console.error('[ERROR] /api/advice:', e.message);
    return res.status(500).json({ ok: false, error: e.message || 'Internal server error' });
  }
});

app.post('/api/parse', async (req, res) => {
  try {
    const { command = '' } = req.body || {};

    if (!command || typeof command !== 'string') {
      return res.status(400).json({ ok: false, error: 'command is required and must be a string' });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Parse this voice command into JSON: "${command}". Return ONLY valid JSON object.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            action: { type: Type.STRING },
            target: { type: Type.STRING },
            value: { type: Type.STRING },
            confidence: { type: Type.NUMBER },
            explanation: { type: Type.STRING }
          },
          required: ['action', 'target', 'confidence', 'explanation']
        }
      }
    });

    let parsed;
    try {
      parsed = JSON.parse(response.text);
    } catch (parseErr) {
      console.warn('[WARN] Could not parse response as JSON:', parseErr.message);
      parsed = { raw: response.text, error: 'JSON parse failed' };
    }

    return res.json({ ok: true, parsed });
  } catch (e) {
    console.error('[ERROR] /api/parse:', e.message);
    return res.status(500).json({ ok: false, error: e.message || 'Internal server error' });
  }
});

app.use((_req, res) => {
  res.status(404).json({ ok: false, error: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`[INFO] droidvoice-backend listening on http://localhost:${PORT}`);
});
