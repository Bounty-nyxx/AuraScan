import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Increase payload limit for base64 images
  app.use(express.json({ limit: '50mb' }));

  // API Routes
  app.post("/api/analyze", async (req, res) => {
    try {
      const { imageBase64, mimeType, mapOptions } = req.body;

      let finalBase64 = imageBase64;
      let finalMimeType = mimeType;

      if (mapOptions) {
        const url = `https://maps.googleapis.com/maps/api/staticmap?center=${mapOptions.lat},${mapOptions.lng}&zoom=${mapOptions.zoom}&size=800x600&maptype=satellite&key=${process.env.GOOGLE_MAPS_PLATFORM_KEY}`;
        const mapRes = await fetch(url);
        if (!mapRes.ok) {
          throw new Error(`Failed to fetch static map: ${mapRes.statusText} - Please ensure the Maps Static API is enabled and billing is configured on your Google Cloud Project.`);
        }
        const arrayBuffer = await mapRes.arrayBuffer();
        finalBase64 = Buffer.from(arrayBuffer).toString('base64');
        finalMimeType = 'image/jpeg';
      }

      if (!finalBase64) {
        return res.status(400).json({ error: "No image provided" });
      }

      const prompt = `Analyze this satellite/aerial image for signs of illegal small-scale mining (Galamsey). 
Look for:
1. Deforestation or unnatural clearing of vegetation.
2. Abnormal water discoloration (muddy, brown, or heavily silted rivers/bodies of water).
3. Barren soil patches or irregular excavation patterns near water sources.
4. Makeshift equipment or washing pits.

Provide a structured JSON response EXACTLY matching this format (no markdown code blocks, just raw JSON):
{
  "riskLevel": "High" | "Medium" | "Low",
  "findings": ["finding 1", "finding 2"],
  "confidenceScore": 85,
  "summary": "Short summary of the analysis"
}`;

      // Call Gemini 
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  data: finalBase64,
                  mimeType: finalMimeType || 'image/jpeg',
                }
              },
              {
                text: prompt
              }
            ]
          }
        ],
        config: {
            responseMimeType: "application/json",
            temperature: 0.2,
        }
      });

      if (!response.text) {
        throw new Error("No text in response");
      }
      
      const jsonResponse = JSON.parse(response.text);
      res.json(jsonResponse);
      
    } catch (error: any) {
      console.error("Gemini API Error:", error);
      res.status(500).json({ error: error.message || "Failed to analyze image" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
