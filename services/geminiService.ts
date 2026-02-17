
import { GoogleGenAI, Type } from "@google/genai";

// Persistent instance
let ai: GoogleGenAI | null = null;

const getAI = () => {
  if (!ai) {
    const apiKey = process.env.API_KEY || "";
    ai = new GoogleGenAI({ apiKey });
  }
  return ai;
};

export const getDailyInsight = async () => {
  try {
    const genAI = getAI();
    const response = await genAI.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: "Provide a short, uplifting Islamic daily verse (Ayah or Hadith) with its English translation and a one-sentence reflection.",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            verse: { type: Type.STRING },
            translation: { type: Type.STRING },
            reflection: { type: Type.STRING },
          },
          required: ["verse", "translation", "reflection"]
        }
      }
    });
    
    return response.text ? JSON.parse(response.text) : null;
  } catch (error) {
    console.error("Gemini Insight Error:", error);
    return null;
  }
};

export const askGuide = async (query: string) => {
  try {
    const genAI = getAI();
    const response = await genAI.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: query,
      config: {
        systemInstruction: "You are 'Nur Guide', a friendly and knowledgeable spiritual assistant for a Muslim prayer app. Provide accurate, moderate, and compassionate information about Islamic practices, history, and spiritual growth. Keep responses concise and focused."
      }
    });
    return response.text || "I'm sorry, I couldn't generate a response.";
  } catch (error) {
    console.error("Gemini Guide Error:", error);
    return "I am having trouble connecting right now. Please try again later.";
  }
};
