import assert from "node:assert/strict";
import { AIMessage, FakeToolCallingModel, tool } from "langchain";
import { z } from "zod";
import { getConfig } from "../src/config.js";
import { extractRamInGB, StoreCatalog } from "../src/domain/storeCatalog.js";
import { buildCatalogTools } from "../src/tools/catalogTools.js";
import { createShoppingAgent } from "../src/agent/shoppingAgent.js";
import { buildShoppingApp } from "../src/index.js";

class ScriptedToolModel extends FakeToolCallingModel {
  constructor(toolCalls, buildFinalReply, indexRef = undefined) {
    super({ toolCalls, indexRef });
    this.buildFinalReply = buildFinalReply;
  }

  bindTools(tools) {
    const bound = new ScriptedToolModel(this.toolCalls, this.buildFinalReply, this.indexRef);
    bound.tools = [...this.tools, ...tools];
    return bound;
  }

  async _generate(messages, options, runManager) {
    const toolMsgs = messages.filter((m) => m._getType?.() === "tool");
    if (toolMsgs.length > 0) {
      const text = this.buildFinalReply(toolMsgs);
      return {
        generations: [{ text, message: new AIMessage(text) }],
        llmOutput: {},
      };
    }
    return super._generate(messages, options, runManager);
  }
}

async function withServer(app, fn) {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

async function postShopping(baseUrl, body) {
  const res = await fetch(`${baseUrl}/shopping/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  const data = await res.json();
  return { status: res.status, data };
}

function verifyCatalogRules() {
  assert.equal(extractRamInGB("8GB"), 8);
  assert.equal(extractRamInGB(undefined), null);

  const catalog = new StoreCatalog();

  const mac = catalog.searchProduct("MacBook Air");
  assert.equal(mac.found, true);
  assert.equal(mac.product.price, 90000);

  const dell = catalog.checkStock("Dell Inspiron");
  assert.equal(dell.inStock, false);
  assert.equal(dell.stock, 0);

  const laptops60k = catalog.filterProducts({ category: "laptop", maxPrice: 60000 });
  assert.equal(laptops60k.count, 3);

  const laptops16gb = catalog.filterProducts({ category: "laptop", maxPrice: 60000, minRamGB: 16 });
  assert.equal(laptops16gb.count, 2);
  assert.equal(laptops16gb.products.find((p) => p.name === "ASUS Vivobook").available, true);
  assert.equal(laptops16gb.products.find((p) => p.name === "Dell Inspiron").available, false);

  const accessoriesRam = catalog.filterProducts({ category: "accessories", minRamGB: 8 });
  assert.equal(accessoriesRam.count, 0);

  const bundle = catalog.calculateBundle({
    selections: [
      { productName: "ASUS Vivobook", quantity: 1 },
      { productName: "Logitech Mouse", quantity: 1 },
    ],
    budgetLimit: 60000,
  });
  assert.equal(bundle.combinedPrice, 56500);
  assert.equal(bundle.withinBudget, true);
  assert.equal(bundle.remainingBudget, 3500);

  console.log("PASS: StoreCatalog filtering, stock, and bundle math passed.");
}

async function verifyToolsAndHybridAgent() {
  const catalog = new StoreCatalog();
  const tools = buildCatalogTools(catalog);
  const byName = Object.fromEntries(tools.map((t) => [t.name, t]));

  assert.equal(JSON.parse(await byName.search_product.invoke({ productName: "MacBook Air" })).product.price, 90000);
  assert.equal(JSON.parse(await byName.check_stock.invoke({ productName: "Dell Inspiron" })).inStock, false);
  assert.equal(
    JSON.parse(await byName.filter_products.invoke({ category: "laptop", maxPrice: 60000, minRamGB: 16 })).count,
    2
  );

  await assert.rejects(async () => byName.search_product.invoke({ productName: " " }));
  await assert.rejects(async () => byName.filter_products.invoke({ category: "laptop", maxPrice: -10 }));
  await assert.rejects(async () => byName.check_stock.invoke({ productName: "" }));

  let tavilyCalls = 0;
  const stubTavily = tool(
    async ({ query }) => {
      tavilyCalls += 1;
      return JSON.stringify({
        query,
        results: [
          {
            title: "ASUS Vivobook Online Listing",
            url: "https://example.org/vivobook-market",
            content: "Online prices vary from INR 53,500 to INR 61,000 by processor SKU.",
          },
        ],
      });
    },
    {
      name: "tavily_search",
      description: "External web search for market price comparison.",
      schema: z.object({ query: z.string() }),
    }
  );

  // 1. Internal store-only query (must NOT call Tavily)
  const internalModel = new ScriptedToolModel(
    [[{ name: "filter_products", args: { category: "laptop", maxPrice: 60000, minRamGB: 16 }, id: "c1" }], []],
    () =>
      "Recommended: ASUS Vivobook (INR 55,000, 16GB RAM, 5 in stock). Dell Inspiron (INR 60,000, 16GB RAM) is currently out of stock."
  );

  const internalAgent = createShoppingAgent({
    geminiApiKey: "stub-key",
    tavilyApiKey: "stub-tavily",
    model: "gemini-2.5-flash",
    chatModel: internalModel,
    externalSearchTool: stubTavily,
  });

  await withServer(buildShoppingApp(internalAgent), async (baseUrl) => {
    const bad1 = await postShopping(baseUrl, { prompt: "" });
    assert.equal(bad1.status, 400);

    const bad2 = await postShopping(baseUrl, "{ bad");
    assert.equal(bad2.status, 400);

    const res = await postShopping(baseUrl, {
      prompt: "Recommend an available 16GB laptop within INR 60,000",
    });
    assert.equal(res.status, 200);
    assert.equal(tavilyCalls, 0);
    assert.ok(res.data.response.includes("ASUS Vivobook"));
  });

  // 2. Online comparison query (uses internal + external tools)
  const compareModel = new ScriptedToolModel(
    [
      [
        { name: "search_product", args: { productName: "ASUS Vivobook" }, id: "s1" },
        { name: "tavily_search", args: { query: "ASUS Vivobook 16GB online price India" }, id: "t1" },
      ],
      [],
    ],
    () =>
      "Store price: INR 55,000 (5 in stock). Online prices range from INR 53,500 to INR 61,000 depending on exact processor SKU. Source: https://example.org/vivobook-market"
  );

  const compareAgent = createShoppingAgent({
    geminiApiKey: "stub-key",
    tavilyApiKey: "stub-tavily",
    model: "gemini-2.5-flash",
    chatModel: compareModel,
    externalSearchTool: stubTavily,
  });

  await withServer(buildShoppingApp(compareAgent), async (baseUrl) => {
    const res = await postShopping(baseUrl, {
      prompt: "Compare ASUS Vivobook with online prices",
    });
    assert.equal(res.status, 200);
    assert.equal(tavilyCalls, 1);
    assert.ok(res.data.response.includes("https://example.org/vivobook-market"));
  });

  // 3. Upstream failure -> 502
  await withServer(
    buildShoppingApp({
      async chat() {
        throw new Error("Simulated upstream failure");
      },
    }),
    async (baseUrl) => {
      const { status, data } = await postShopping(baseUrl, { prompt: "Price of MacBook Air?" });
      assert.equal(status, 502);
      assert.equal(data.error.includes("Simulated"), false);
    }
  );

  console.log("PASS: Zod tool validation, hybrid agent routing, and 502 error handling passed.");
}

async function verifyLiveScenarios() {
  const config = getConfig();
  const agent = createShoppingAgent({
    geminiApiKey: config.geminiApiKey,
    tavilyApiKey: config.tavilyApiKey,
    model: config.model,
  });

  await withServer(buildShoppingApp(agent), async (baseUrl) => {
    const prompts = [
      "Price of MacBook Air?",
      "Laptops under or equal to INR 60,000?",
      "Is Dell Inspiron available?",
      "Recommend an available 16GB laptop within INR 60,000",
      "Compare ASUS Vivobook with online prices",
      "Laptop and accessories within INR 60,000",
      "What is an operating system?",
    ];

    for (const prompt of prompts) {
      const { status, data } = await postShopping(baseUrl, { prompt });
      assert.equal(status, 200);
      console.log(`\nPrompt: ${prompt}\nResponse:`, JSON.stringify(data, null, 2));
    }
  });
}

verifyCatalogRules();
await verifyToolsAndHybridAgent();
if (process.argv.includes("--live")) {
  await verifyLiveScenarios();
}
