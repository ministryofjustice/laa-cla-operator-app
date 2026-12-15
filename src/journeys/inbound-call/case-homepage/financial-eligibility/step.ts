import { step } from "@ministryofjustice/hmpps-forge/core/authoring";
import { financialEligibilityBlock } from "./block.js";
import { homepageBadgesBlock } from "#src/journeys/helpers/homepageBadges.js";

export const financialEligibilityStep = step({
  code: "financial-eligibility",
  path: "/financial-eligibility",
  title: "Financial eligibility",
  reachability: {
    entryWhen: true,
  },
  view: {
    template: "main/case-homepage.njk",
  },
  blocks: [homepageBadgesBlock, financialEligibilityBlock],
});
