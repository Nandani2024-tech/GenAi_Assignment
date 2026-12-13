import { tool } from "langchain";
import { z } from "zod";
import { findUniversityPolicy } from "../data/policies.js";

const topicLookupSchema = z.object({
  topic: z
    .string()
    .trim()
    .min(1, "topic must not be blank")
    .describe(
      "Single policy topic name to check in university records (attendance, examination, fees, library, assignments, scholarship)."
    ),
});

export function createUniversityLookupTool() {
  return tool(
    async ({ topic }) => {
      console.log(`[NandaniHelpdeskTool] get_university_information invoked with topic="${topic}"`);
      const lookupResult = findUniversityPolicy(topic);
      return JSON.stringify(lookupResult);
    },
    {
      name: "get_university_information",
      description:
        "Looks up official university policy details for topics including attendance, examination, fees, library, assignments, and scholarship.",
      schema: topicLookupSchema,
    }
  );
}
