import express from "express";
import { pathToFileURL } from "node:url";
import { getConfig } from "./config.js";
import { createHelpdeskAgent } from "./agent/helpdeskAgent.js";
import { validateHelpdeskRequest } from "./middleware/validateHelpdeskRequest.js";
import { createHelpdeskController } from "./controllers/helpdeskController.js";

export function buildHelpdeskApp(helpdeskAgent) {
  const app = express();
  app.use(express.json());

  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Malformed JSON request body." });
    }
    return next(err);
  });

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "healthy" });
  });

  app.post("/helpdesk/chat", validateHelpdeskRequest, createHelpdeskController(helpdeskAgent));

  return app;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const config = getConfig();
  const agent = createHelpdeskAgent({
    geminiApiKey: config.geminiApiKey,
    model: config.model,
  });

  const app = buildHelpdeskApp(agent);
  app.listen(config.port, () => {
    console.log(`Helpdesk API running at http://localhost:${config.port} (model: ${config.model})`);
  });
}
