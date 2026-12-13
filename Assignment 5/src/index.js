import express from "express";
import { pathToFileURL } from "node:url";
import { getConfig } from "./config.js";
import { createExpenseAgent } from "./agent/expenseAgent.js";
import { validateExpenseBody } from "./middleware/validateExpenseBody.js";
import { createExpenseController } from "./controllers/expenseController.js";

export function buildExpenseApp(expenseAgent) {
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

  app.post("/expenses/chat", validateExpenseBody, createExpenseController(expenseAgent));

  return app;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const config = getConfig();
  const agent = createExpenseAgent({
    geminiApiKey: config.geminiApiKey,
    model: config.model,
  });

  const app = buildExpenseApp(agent);
  app.listen(config.port, () => {
    console.log(`Expense API running at http://localhost:${config.port} (model: ${config.model})`);
  });
}
