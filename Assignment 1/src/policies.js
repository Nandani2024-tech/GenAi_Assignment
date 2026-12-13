export const POLICY_CLAUSES = Object.freeze([
  { id: "returns", rule: "Returns are accepted within seven days of delivery." },
  { id: "refunds", rule: "Refunds take five to seven business days after approval." },
  { id: "damaged_items", rule: "Damaged products are eligible for replacement after verification." },
  { id: "cancellations", rule: "Orders may be cancelled only before shipment." },
]);

export const TONE_PROFILES = Object.freeze({
  professional: {
    label: "professional",
    guidance: "Keep the message polite, objective, concise, and business-appropriate.",
  },
  friendly: {
    label: "friendly",
    guidance: "Keep the message warm, conversational, and welcoming while remaining accurate.",
  },
  apologetic: {
    label: "apologetic",
    guidance: "Lead with genuine empathy and a clear apology while stating policy facts calmly.",
  },
});

export const SUPPORTED_TONES = Object.freeze(Object.keys(TONE_PROFILES));
