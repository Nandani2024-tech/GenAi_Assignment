import { SUPPORTED_TONES } from "../policies.js";

function isBlankString(value) {
  return typeof value !== "string" || value.trim().length === 0;
}

/**
 * Middleware that validates request fields before invoking the Gemini service.
 */
export function validateSupportRequest(req, res, next) {
  const body = req.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({ error: "Request body must be a valid JSON object." });
  }

  const { customerName, complaint, tone } = body;

  if (isBlankString(customerName)) {
    return res.status(400).json({ error: "customerName must be a non-empty string." });
  }

  if (isBlankString(complaint)) {
    return res.status(400).json({ error: "complaint must be a non-empty string." });
  }

  if (isBlankString(tone)) {
    return res.status(400).json({
      error: `tone is required and must be one of: ${SUPPORTED_TONES.join(", ")}.`,
    });
  }

  const normalizedTone = tone.trim().toLowerCase();
  if (!SUPPORTED_TONES.includes(normalizedTone)) {
    return res.status(400).json({
      error: `Invalid tone '${tone.trim()}'. Choose one of: ${SUPPORTED_TONES.join(", ")}.`,
    });
  }

  req.validatedSupportInput = {
    customerName: customerName.trim(),
    complaint: complaint.trim(),
    tone: normalizedTone,
  };

  return next();
}
