import assert from "node:assert/strict";
import { AIMessage, FakeToolCallingModel } from "langchain";
import { getConfig } from "../src/config.js";
import { findUniversityPolicy } from "../src/data/policies.js";
import { createUniversityLookupTool } from "../src/tools/universityInfoTool.js";
import { createHelpdeskAgent } from "../src/agent/helpdeskAgent.js";
import { buildHelpdeskApp } from "../src/index.js";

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

async function postHelpdesk(baseUrl, body) {
  const res = await fetch(`${baseUrl}/helpdesk/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function verifyLookupAndTool() {
  const lib = findUniversityPolicy("LIBRARY");
  assert.equal(lib.status, "found");
  assert.ok(lib.information.includes("8 AM to 10 PM"));

  const unknown = findUniversityPolicy("hostel wifi password");
  assert.equal(unknown.status, "not_found");

  const tool = createUniversityLookupTool();
  const result = JSON.parse(await tool.invoke({ topic: "scholarship" }));
  assert.equal(result.status, "found");
  assert.ok(result.information.includes("CGPA above 9"));

  await assert.rejects(async () => tool.invoke({ topic: "   " }));
  await assert.rejects(async () => tool.invoke({}));

  console.log("PASS: Policy lookup and Zod tool schema validation passed.");
}

async function verifyAgentAndApi() {
  const stubModel = new FakeToolCallingModel({
    toolCalls: [
      [{ name: "get_university_information", args: { topic: "attendance" }, id: "t1" }],
      [],
    ],
  });

  const baseGenerate = stubModel._generate.bind(stubModel);
  stubModel._generate = async (messages, options, runManager) => {
    const toolMsgs = messages.filter((m) => m._getType?.() === "tool");
    if (toolMsgs.length > 0) {
      assert.ok(String(toolMsgs[0].content).includes("75%"));
      return {
        generations: [
          {
            text: "Attendance policy",
            message: new AIMessage(
              "The minimum attendance requirement is 75%, so 70% is below the threshold. Please contact academic administration for guidance."
            ),
          },
        ],
      };
    }
    return baseGenerate(messages, options, runManager);
  };

  const agent = createHelpdeskAgent({
    geminiApiKey: "stub-key",
    model: "gemini-2.5-flash",
    chatModel: stubModel,
  });

  await withServer(buildHelpdeskApp(agent), async (baseUrl) => {
    const invalid1 = await postHelpdesk(baseUrl, { prompt: "" });
    assert.equal(invalid1.status, 400);

    const invalid2 = await postHelpdesk(baseUrl, "{ broken");
    assert.equal(invalid2.status, 400);

    const ok = await postHelpdesk(baseUrl, { prompt: "Is 70% attendance enough?" });
    assert.equal(ok.status, 200);
    assert.ok(ok.data.response.includes("75%"));
    assert.equal(Object.keys(ok.data).length, 1);
  });

  await withServer(
    buildHelpdeskApp({
      async ask() {
        throw new Error("Simulated Gemini outage");
      },
    }),
    async (baseUrl) => {
      const { status, data } = await postHelpdesk(baseUrl, { prompt: "Library hours?" });
      assert.equal(status, 502);
      assert.equal(data.error.includes("Simulated"), false);
    }
  );

  console.log("PASS: Offline agent, validation, and 502 error handling passed.");
}

async function verifyLivePrompts() {
  const config = getConfig();
  const agent = createHelpdeskAgent({
    geminiApiKey: config.geminiApiKey,
    model: config.model,
  });

  await withServer(buildHelpdeskApp(agent), async (baseUrl) => {
    const prompts = [
      "Can I enter the library at 9 PM?",
      "When must I pay fees?",
      "Is 70% attendance enough?",
      "When are exams and fees due?",
      "What is the hostel Wi-Fi password?",
      "Am I guaranteed a scholarship with 9.2 CGPA?",
    ];

    for (const prompt of prompts) {
      const { status, data } = await postHelpdesk(baseUrl, { prompt });
      assert.equal(status, 200);
      console.log(`\nPrompt: ${prompt}\nResponse:`, JSON.stringify(data, null, 2));
    }
  });
}

await verifyLookupAndTool();
await verifyAgentAndApi();
if (process.argv.includes("--live")) {
  await verifyLivePrompts();
}
