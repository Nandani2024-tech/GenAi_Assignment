function isNonEmptyString(val) {
  return typeof val === "string" && val.trim().length > 0;
}

/**
 * Middleware validating POST /career/analyze payloads before invoking the agent.
 */
export function validateCareerRequest(req, res, next) {
  const body = req.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({ error: "Request body must be a JSON object." });
  }

  const { targetRole, currentSkills, experienceLevel, location, weeksAvailable } = body;

  if (!isNonEmptyString(targetRole)) {
    return res.status(400).json({ error: "targetRole must be a non-empty string." });
  }
  if (!isNonEmptyString(experienceLevel)) {
    return res.status(400).json({ error: "experienceLevel must be a non-empty string." });
  }
  if (!isNonEmptyString(location)) {
    return res.status(400).json({ error: "location must be a non-empty string." });
  }

  if (!Array.isArray(currentSkills)) {
    return res.status(400).json({ error: "currentSkills must be an array of strings." });
  }

  const sanitizedSkills = [];
  for (const item of currentSkills) {
    if (!isNonEmptyString(item)) {
      return res.status(400).json({ error: "Every item in currentSkills must be a non-empty string." });
    }
    sanitizedSkills.push(item.trim());
  }

  let roadmapWeeks = 4;
  if (weeksAvailable !== undefined) {
    if (!Number.isInteger(weeksAvailable) || weeksAvailable < 1 || weeksAvailable > 52) {
      return res.status(400).json({
        error: "weeksAvailable must be an integer between 1 and 52 when provided.",
      });
    }
    roadmapWeeks = weeksAvailable;
  }

  req.careerProfile = {
    targetRole: targetRole.trim(),
    currentSkills: sanitizedSkills,
    experienceLevel: experienceLevel.trim(),
    location: location.trim(),
    weeksAvailable: roadmapWeeks,
  };

  return next();
}
