import express from "express";
import { pathToFileURL } from "node:url";
import { getConfig } from "./config.js";
import { createCareerResearchAgent } from "./agent/careerResearchAgent.js";
import { validateCareerRequest } from "./middleware/validateCareerRequest.js";
import { createCareerController } from "./controllers/careerController.js";

export function buildCareerApp(careerAgent) {
  const app = express();

  app.use(express.json());

  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Malformed JSON in request body." });
    }
    return next(err);
  });

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "healthy" });
  });

  app.post("/career/analyze", validateCareerRequest, createCareerController(careerAgent));

  return app;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const config = getConfig();
  const careerAgent = createCareerResearchAgent({
    geminiApiKey: config.geminiApiKey,
    tavilyApiKey: config.tavilyApiKey,
    model: config.model,
  });

  const app = buildCareerApp(careerAgent);
  app.listen(config.port, () => {
    console.log(`Career research API running at http://localhost:${config.port} (model: ${config.model})`);
  });
}
