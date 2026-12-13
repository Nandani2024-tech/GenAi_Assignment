import express from "express";
import { pathToFileURL } from "node:url";
import { getConfig } from "./config.js";
import { createInterviewEvaluator } from "./ai/interviewEvaluator.js";
import { validateEvaluationBody } from "./middleware/validateEvaluationBody.js";
import { createInterviewController } from "./controllers/interviewController.js";

export function buildApp(evaluator) {
  const app = express();

  app.use(express.json());

  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Malformed JSON request body." });
    }
    return next(err);
  });

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.post("/interview/evaluate", validateEvaluationBody, createInterviewController(evaluator));

  return app;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const config = getConfig();
  const evaluator = createInterviewEvaluator({
    apiKey: config.apiKey,
    model: config.model,
  });

  const app = buildApp(evaluator);
  app.listen(config.port, () => {
    console.log(`Interview feedback server running at http://localhost:${config.port} (model: ${config.model})`);
  });
}
