# Assignment 2 — AI Interview Feedback System (Nandani)

An Express API powered by LangChain (`@langchain/google` `ChatGoogle`) that evaluates technical interview answers against a structured rubric and returns actionable feedback.

## Highlights

- Single `ChatGoogle` model instance initialized at server startup (`src/ai/interviewEvaluator.js`).
- Express validation middleware (`src/middleware/validateEvaluationBody.js`) returning HTTP `400` on invalid/blank fields before calling `llm.invoke()`.
- Supports optional `referenceAnswer` (bonus) as a distinct prompt section.
- Defends against instruction injection by treating `candidateAnswer` strictly as JSON-serialized untrusted data.

## Structure

```text
Assignment 2/
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── src/
│   ├── config.js
│   ├── index.js
│   ├── rubric.js
│   ├── ai/interviewEvaluator.js
│   ├── controllers/interviewController.js
│   └── middleware/validateEvaluationBody.js
└── tests/
    └── verifyEvaluator.js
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
   - `PORT=3004`
   - `GEMINI_API_KEY=<your_key>`
   - `GEMINI_MODEL=gemini-2.5-flash`
3. Start the API:
   ```bash
   npm start
   ```
4. Run verification:
   - Offline contract, validation, and error-handling tests:
     ```bash
     npm test
     ```
   - Live Gemini tests (requires a valid API key):
     ```bash
     npm run test:live
     ```

## API

### `POST /interview/evaluate`

Request:
```json
{
  "topic": "JavaScript",
  "difficulty": "beginner",
  "question": "What is a closure in JavaScript?",
  "candidateAnswer": "A closure is when a function is inside another function."
}
```
Optional bonus field: `"referenceAnswer": "..."`

Response (`200 OK`):
```json
{
  "response": "Score: 4/10\nVerdict: Partially correct\nStrengths: ...\nMissing concepts: ...\nImproved answer: ...\nFollow-up: ..."
}
```
