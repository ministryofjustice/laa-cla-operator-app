import { step } from "@ministryofjustice/hmpps-forge/core/authoring";
import { financialEligibilityBlock } from "./block.js";
import {
  caseBadgesBlock,
  homepageBannerBlock,
  submitCaseNotes,
} from "#src/journeys/helpers/components/index.js";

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
  blocks: [homepageBannerBlock, caseBadgesBlock, financialEligibilityBlock],
  onSubmission: [submitCaseNotes],
});
