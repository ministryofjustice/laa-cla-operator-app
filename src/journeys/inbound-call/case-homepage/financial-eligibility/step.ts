import { step } from "@ministryofjustice/hmpps-forge/core/authoring";
import { financialEligibilityBlock } from "./block.js";
import { homepageBannerBlock } from "#src/journeys/helpers/homepageBanner.js";
import { submitCaseNotes } from "#src/journeys/helpers/caseNotes.js";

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
  blocks: [homepageBannerBlock, financialEligibilityBlock],
  onSubmission: [submitCaseNotes],
});
