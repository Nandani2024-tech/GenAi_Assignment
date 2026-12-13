import dotenv from "dotenv";

dotenv.config({ override: true });

export function getConfig() {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();
  const model = (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();
  const port = Number.parseInt(process.env.PORT || "3004", 10);

  if (!apiKey) {
    throw new Error("API key missing: configure GEMINI_API_KEY or GOOGLE_API_KEY.");
  }

  if (Number.isNaN(port) || port <= 0) {
    throw new Error("Invalid PORT configuration.");
  }

  return Object.freeze({ apiKey, model, port });
}
