# Assignment 4 — AI University Helpdesk Agent (Nandani)

An Express REST service backed by LangChain `createAgent()`, `@langchain/google` (`ChatGoogle`), and a custom Zod-validated `get_university_information` tool.

## Features

- Custom `get_university_information` tool wrapping deterministic policy lookup (`src/data/policies.js`) with a Zod schema (`src/tools/universityInfoTool.js`).
- No Tavily web search; all university policy facts come strictly from internal data via tool calls.
- Middleware validation (`400 Bad Request`) before agent invocation and safe `502` handling on upstream failures.
- Terminal logging of every tool call (`[NandaniHelpdeskTool]`).

## Structure

```text
Assignment 4/
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── src/
│   ├── config.js
│   ├── index.js
│   ├── agent/helpdeskAgent.js
│   ├── controllers/helpdeskController.js
│   ├── data/policies.js
│   ├── middleware/validateHelpdeskRequest.js
│   └── tools/universityInfoTool.js
└── tests/
    └── verifyHelpdesk.js
```

## Setup & Run

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env` from `.env.example`:
   ```bash
   cp .env.example .env
   ```
   - `PORT=3008`
   - `GEMINI_API_KEY=<your_gemini_key>`
   - `GEMINI_MODEL=gemini-2.5-flash`
3. Start the server:
   ```bash
   npm start
   ```
4. Run tests:
   - Offline lookup, Zod tool validation, and agent checks:
     ```bash
     npm test
     ```
   - Live Gemini tests (requires valid `GEMINI_API_KEY`):
     ```bash
     npm run test:live
     ```

## API

### `POST /helpdesk/chat`

Request:
```json
{
  "prompt": "What happens if my attendance is 70%?"
}
```

Response (`200 OK`):
```json
{
  "response": "..."
}
```
