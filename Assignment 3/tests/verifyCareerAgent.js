import assert from "node:assert/strict";
import { AIMessage, FakeToolCallingModel, tool } from "langchain";
import { z } from "zod";
import { getConfig } from "../src/config.js";
import { createCareerResearchAgent } from "../src/agent/careerResearchAgent.js";
import { buildCareerApp } from "../src/index.js";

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

async function postCareerAnalyze(baseUrl, body) {
  const res = await fetch(`${baseUrl}/career/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function runOfflineAgentVerification() {
  let searchCallCount = 0;

  const stubSearchTool = tool(
    async ({ query }) => {
      searchCallCount += 1;
      return JSON.stringify({
        query,
        results: [
          {
            title: "Frontend Engineer Hiring Trends India",
            url: "https://example.org/frontend-trends-india",
            content: "TypeScript, React, Next.js, state management, testing, and web performance optimization.",
          },
        ],
      });
    },
    {
      name: "tavily_search",
      description: "Search web for current job requirements.",
      schema: z.object({ query: z.string() }),
    }
  );

  const stubModel = new FakeToolCallingModel({
    toolCalls: [
      [{ name: "tavily_search", args: { query: "Frontend Developer React skills India" }, id: "call_1" }],
      [],
    ],
  });

  const baseGenerate = stubModel._generate.bind(stubModel);
  stubModel._generate = async (messages, options, runManager) => {
    if (messages.some((m) => m._getType?.() === "tool")) {
      return {
        generations: [
          {
            text: "Career Roadmap",
            message: new AIMessage(
              [
                "Market Requirements: TypeScript, React, Next.js, testing, performance.",
                "Strengths: React.",
                "Skill Gaps: TypeScript, Next.js, automated testing.",
                "4-Week Roadmap: Week 1 TypeScript -> Week 2 React Testing -> Week 3 Next.js -> Week 4 Portfolio Deployment.",
                "Projects: Accessible Dashboard with TypeScript + Next.js.",
                "Sources: https://example.org/frontend-trends-india",
              ].join("\n")
            ),
          },
        ],
      };
    }
    return baseGenerate(messages, options, runManager);
  };

  const agent = createCareerResearchAgent({
    geminiApiKey: "stub-gemini",
    tavilyApiKey: "stub-tavily",
    model: "gemini-2.5-flash",
    chatModel: stubModel,
    searchTool: stubSearchTool,
  });

  await withServer(buildCareerApp(agent), async (baseUrl) => {
    const invalidInputs = [
      { targetRole: "   ", currentSkills: [], experienceLevel: "Fresher", location: "India" },
      { targetRole: "Frontend", currentSkills: "React", experienceLevel: "Fresher", location: "India" },
      { targetRole: "Frontend", currentSkills: [""], experienceLevel: "Fresher", location: "India" },
      { targetRole: "Frontend", currentSkills: [], experienceLevel: "", location: "India" },
      { targetRole: "Frontend", currentSkills: [], experienceLevel: "Fresher", location: null },
      { targetRole: "Frontend", currentSkills: [], experienceLevel: "Fresher", location: "India", weeksAvailable: 100 },
      "{ bad json",
    ];

    for (const payload of invalidInputs) {
      const { status } = await postCareerAnalyze(baseUrl, payload);
      assert.equal(status, 400);
      assert.equal(searchCallCount, 0, "Validation must block invalid requests before agent runs");
    }

    const res = await postCareerAnalyze(baseUrl, {
      targetRole: "Frontend Developer",
      currentSkills: ["React"],
      experienceLevel: "Fresher",
      location: "India",
      weeksAvailable: 4,
    });
    assert.equal(res.status, 200);
    assert.equal(searchCallCount, 1);
    assert.ok(res.data.response.includes("https://example.org/frontend-trends-india"));
    assert.equal(Object.keys(res.data).length, 1, "Response should expose only the response field");

    stubModel.index = 0;
    const emptySkillsRes = await postCareerAnalyze(baseUrl, {
      targetRole: "AI Engineer",
      currentSkills: [],
      experienceLevel: "Fresher",
      location: "India",
    });
    assert.equal(emptySkillsRes.status, 200);
    assert.equal(searchCallCount, 2);
  });

  await withServer(
    buildCareerApp({
      async analyze() {
        throw new Error("Simulated search outage");
      },
    }),
    async (baseUrl) => {
      const { status, data } = await postCareerAnalyze(baseUrl, {
        targetRole: "Backend Developer",
        currentSkills: ["Node.js"],
        experienceLevel: "Fresher",
        location: "India",
      });
      assert.equal(status, 502);
      assert.equal(data.error.includes("Simulated"), false);
    }
  );

  console.log("PASS: Offline validation, createAgent tool-loop, and 502 error handling passed.");
}

async function runLiveCareerVerification() {
  const config = getConfig();
  const agent = createCareerResearchAgent({
    geminiApiKey: config.geminiApiKey,
    tavilyApiKey: config.tavilyApiKey,
    model: config.model,
  });

  await withServer(buildCareerApp(agent), async (baseUrl) => {
    const scenarios = [
      {
        label: "Backend Developer (India)",
        body: {
          targetRole: "Backend Developer",
          currentSkills: ["JavaScript", "Node.js", "Express", "MongoDB"],
          experienceLevel: "Fresher",
          location: "India",
        },
        expectedStatus: 200,
      },
      {
        label: "Missing targetRole (400)",
        body: {
          currentSkills: ["React"],
          experienceLevel: "Fresher",
          location: "India",
        },
        expectedStatus: 400,
      },
    ];

    for (const s of scenarios) {
      const { status, data } = await postCareerAnalyze(baseUrl, s.body);
      assert.equal(status, s.expectedStatus);
      console.log(`\n--- ${s.label} (HTTP ${status}) ---`);
      console.log(JSON.stringify(data, null, 2));
    }
  });
}

await runOfflineAgentVerification();
if (process.argv.includes("--live")) {
  await runLiveCareerVerification();
}
