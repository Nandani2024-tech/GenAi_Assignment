# Assignment 1 — AI Customer Support Assistant (Nandani)

An Express REST service using the `@google/genai` SDK to generate policy-compliant e-commerce support responses in `professional`, `friendly`, or `apologetic` tones.

## Key Capabilities

- Single `GoogleGenAI` client created once during app initialization (`src/ai/supportResponder.js`).
- Dedicated Express validation middleware (`src/middleware/validateSupportRequest.js`) rejecting blank/invalid payloads and unsupported tones with HTTP `400`.
- Strict prompt separation between company policies, tone profile, and JSON-serialized untrusted customer data.
- Safe HTTP `502` handling when the upstream Gemini API fails or returns empty text.

## Folder Layout

```text
Assignment 1/
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── src/
│   ├── config.js
│   ├── index.js
│   ├── policies.js
│   ├── ai/supportResponder.js
│   ├── controllers/supportController.js
│   └── middleware/validateSupportRequest.js
└── tests/
    └── verifyApi.js
```

## Setup & Usage

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   Update `.env`:
   - `PORT=3002`
   - `GEMINI_API_KEY=<your_api_key>`
   - `GEMINI_MODEL=gemini-2.5-flash`
3. Run the server:
   ```bash
   npm start
   ```
4. Run the verification suite:
   ```bash
   npm test
   ```

## Endpoint

### `POST /support/reply`

Request JSON:
```json
{
  "customerName": "Rahul",
  "complaint": "I received a damaged product yesterday.",
  "tone": "professional"
}
```

Response (`200 OK`):
```json
{
  "response": "Dear Rahul, ..."
}
```

Error statuses:
- `400 Bad Request`: Invalid JSON, missing/blank fields, or unsupported `tone`.
- `502 Bad Gateway`: Upstream model error or empty response.
