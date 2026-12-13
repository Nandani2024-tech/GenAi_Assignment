import express from "express";
import { pathToFileURL } from "node:url";
import { getConfig } from "./config.js";
import { createShoppingAgent } from "./agent/shoppingAgent.js";
import { validateShoppingBody } from "./middleware/validateShoppingBody.js";
import { createShoppingController } from "./controllers/shoppingController.js";

export function buildShoppingApp(shoppingAgent) {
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

  app.post("/shopping/chat", validateShoppingBody, createShoppingController(shoppingAgent));

  return app;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const config = getConfig();
  const agent = createShoppingAgent({
    geminiApiKey: config.geminiApiKey,
    tavilyApiKey: config.tavilyApiKey,
    model: config.model,
  });

  const app = buildShoppingApp(agent);
  app.listen(config.port, () => {
    console.log(`Shopping advisor API running at http://localhost:${config.port} (model: ${config.model})`);
  });
}
