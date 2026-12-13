export const universityInformation = [
  { topic: "attendance", information: "Students must maintain a minimum attendance of 75%." },
  { topic: "examination", information: "End-term examinations begin on December 15." },
  { topic: "fees", information: "The semester fee payment deadline is December 5." },
  { topic: "library", information: "The library is open from 8 AM to 10 PM." },
  { topic: "assignments", information: "Late submissions carry a penalty of 10% per day." },
  { topic: "scholarship", information: "Students with a CGPA above 9 are eligible to apply for a merit scholarship." },
];

const SYNONYM_MAP = {
  exams: "examination",
  exam: "examination",
  fee: "fees",
  assignment: "assignments",
  scholarships: "scholarship",
  books: "library",
};

/**
 * Looks up a single topic from the university information store.
 */
export function findUniversityPolicy(topicQuery) {
  if (typeof topicQuery !== "string") {
    return { status: "not_found", topic: "", message: "Invalid topic input." };
  }

  const cleaned = topicQuery.trim().toLowerCase().replace(/\s+/g, " ");
  if (!cleaned) {
    return { status: "not_found", topic: "", message: "Empty topic provided." };
  }

  const canonical = SYNONYM_MAP[cleaned] || cleaned;
  const direct = universityInformation.find((record) => record.topic === canonical);
  if (direct) {
    return { status: "found", topic: direct.topic, information: direct.information };
  }

  const keywordMatch = universityInformation.find(
    (record) => cleaned.includes(record.topic) || (canonical.length >= 3 && record.topic.includes(canonical))
  );
  if (keywordMatch) {
    return { status: "found", topic: keywordMatch.topic, information: keywordMatch.information };
  }

  return {
    status: "not_found",
    topic: cleaned,
    message: `No official record found for "${cleaned}".`,
  };
}
