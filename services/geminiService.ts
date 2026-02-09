
import { GoogleGenAI, Type } from "@google/genai";
import { PhoneIntent } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

/**
 * Provides deep technical guidance for Android Voice Automation
 */
export const getAIAdvice = async (stepTitle: string, userQuery: string) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: `Role: Elite Senior Android Architect (AOSP/Systems level).
      Context: User is developing "DroidVoice", a voice-controlled automation app.
      Current Milestone: "${stepTitle}"
      
      User Inquiry: "${userQuery}"
      
      Instruction: 
      1. Provide production-grade engineering advice.
      2. Include advanced Kotlin/Java snippets where applicable.
      3. Focus on lifecycle, battery safety, and AccessibilityService stability.
      4. Use professional technical terminology.`,
      config: {
        thinkingConfig: { thinkingBudget: 4000 }
      }
    });
    return response.text;
  } catch (error) {
    console.error("AI Advice Error:", error);
    return "Technical consultant currently re-indexing. Please attempt communication later.";
  }
};

/**
 * Parses natural language into a structured PhoneIntent using Gemini Flash
 */
export const parseIntent = async (command: string): Promise<PhoneIntent | null> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Parse this voice command into a structured Android system intent: "${command}".
      
      CRITICAL: The user can ask to open ANY app. If the command is "Open [Name]" or "Launch [Name]", set target to "APP_LAUNCH" and value to the "[Name]".
      
      Available Targets: WIFI, BLUETOOTH, BRIGHTNESS, VOLUME, FLASHLIGHT, APP_LAUNCH, CALL, SMS, SETTINGS.
      Available Actions: TOGGLE_ON, TOGGLE_OFF, SET_VALUE, LAUNCH, EXECUTE, QUERY.
      
      Requirements:
      - Extract the app name accurately even if it's unusual (e.g., "Open ChatGPT", "Launch MyCustomApp").
      - For values like "dim" or "dark", use low brightness values (e.g., 20).
      - Return ONLY a valid JSON object.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            action: { type: Type.STRING },
            target: { type: Type.STRING },
            value: { type: Type.STRING },
            confidence: { type: Type.NUMBER },
            explanation: { type: Type.STRING }
          },
          required: ["action", "target", "confidence", "explanation"]
        }
      }
    });
    
    return JSON.parse(response.text) as PhoneIntent;
  } catch (e) {
    console.error("Intent Parsing Error:", e);
    return null;
  }
};

/**
 * Generates high-quality UI mockups
 */
export const generateUIConcept = async (stepTitle: string) => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: `A futuristic, high-fidelity Material Design 3 mockup for a voice-automated Android app feature: ${stepTitle}. Dark mode, AMOLED blacks, indigo and emerald accents, detailed system icons, glassy translucent panels.` }],
      },
      config: {
        imageConfig: { aspectRatio: "4:3" },
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
    }
    return null;
  } catch (error) {
    return null;
  }
};
