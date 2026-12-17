import { step } from "@ministryofjustice/hmpps-forge/core/authoring";
import { financialEligibilityBlock } from "./block.js";
import { homepageBannerBlock } from "#src/journeys/helpers/components/homepageBanner.js";
import { homepageBadgesBlock } from "#src/journeys/helpers/components/caseBadges.js";

export const financialEligibilityStep = step({
  code: "financial-eligibility",
  path: "/financial-eligibility",
  title: "Financial eligibility",
  reachability: {
    entryWhen: true,
  },
  view: {
    template: "main/forms/case-form.njk",
  },
  blocks: [homepageBannerBlock, homepageBadgesBlock, financialEligibilityBlock],
});
