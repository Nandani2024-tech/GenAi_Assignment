import dotenv from "dotenv";

dotenv.config({ override: true });

export function getConfig() {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  const model = (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();
  const port = Number.parseInt(process.env.PORT || "3002", 10);

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing. Set it in .env or environment variables.");
  }

  if (Number.isNaN(port) || port <= 0) {
    throw new Error("PORT must be a positive integer.");
  }

  return Object.freeze({ apiKey, model, port });
}
