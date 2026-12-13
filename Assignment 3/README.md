# Assignment 3 — AI Career Research Assistant (Nandani)

An Express backend combining LangChain `createAgent()`, `@langchain/google` (`ChatGoogle`), and `@langchain/tavily` (`TavilySearch`) to research current role requirements and build tailored learning roadmaps.

## Highlights

- `POST /career/analyze` middleware (`src/middleware/validateCareerRequest.js`) validating `targetRole`, `experienceLevel`, `location`, `currentSkills` (`[]` permitted), and optional `weeksAvailable` (bonus, 1–52).
- `createAgent()` configured with `TavilySearch` and prompt instructions requiring search evidence and strict citation of retrieved URLs.
- Terminal callback logging (`[NandaniCareerAgent]`) capturing tool invocations without exposing raw intermediate tool messages to API clients.

## Folder Structure

```text
Assignment 3/
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── src/
│   ├── config.js
│   ├── index.js
│   ├── agent/careerResearchAgent.js
│   ├── controllers/careerController.js
│   └── middleware/validateCareerRequest.js
└── tests/
    └── verifyCareerAgent.js
```

## Setup & Commands

1. Install packages:
   ```bash
   npm install
   ```
2. Configure `.env` from `.env.example`:
   ```bash
   cp .env.example .env
   ```
   - `PORT=3006`
   - `GEMINI_API_KEY=<your_gemini_key>`
   - `GEMINI_MODEL=gemini-2.5-flash`
   - `TAVILY_API_KEY=<your_tavily_key>`
3. Start the server:
   ```bash
   npm start
   ```
4. Run tests:
   - Offline validation + `createAgent` tool-loop tests:
     ```bash
     npm test
     ```
   - Live Gemini + Tavily tests (requires valid keys):
     ```bash
     npm run test:live
     ```

## API

### `POST /career/analyze`

Request:
```json
{
  "targetRole": "Backend Developer",
  "currentSkills": ["JavaScript", "Node.js", "Express", "MongoDB"],
  "experienceLevel": "Fresher",
  "location": "India"
}
```

Response (`200 OK`):
```json
{
  "response": "..."
}
```
