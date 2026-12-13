import express from "express";
import { pathToFileURL } from "node:url";
import { getConfig } from "./config.js";
import { createSupportResponder } from "./ai/supportResponder.js";
import { validateSupportRequest } from "./middleware/validateSupportRequest.js";
import { createSupportController } from "./controllers/supportController.js";

export function buildServer(supportResponder) {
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

  app.post("/support/reply", validateSupportRequest, createSupportController(supportResponder));

  return app;
}

const isEntryPoint =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isEntryPoint) {
  const config = getConfig();
  const responder = createSupportResponder({
    apiKey: config.apiKey,
    model: config.model,
  });

  const app = buildServer(responder);
  app.listen(config.port, () => {
    console.log(`Customer support API running at http://localhost:${config.port} (model: ${config.model})`);
  });
}
