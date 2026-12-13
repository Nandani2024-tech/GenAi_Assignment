import dotenv from "dotenv";

dotenv.config({ override: true });

export function getConfig() {
  const geminiApiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();
  const tavilyApiKey = (process.env.TAVILY_API_KEY || "").trim();
  const model = (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();
  const port = Number.parseInt(process.env.PORT || "3006", 10);

  if (!geminiApiKey) {
    throw new Error("GEMINI_API_KEY (or GOOGLE_API_KEY) is required.");
  }

  if (!tavilyApiKey) {
    throw new Error("TAVILY_API_KEY is required.");
  }

  if (Number.isNaN(port) || port <= 0) {
    throw new Error("PORT must be a positive integer.");
  }

  return Object.freeze({
    geminiApiKey,
    tavilyApiKey,
    model,
    port,
  });
}
