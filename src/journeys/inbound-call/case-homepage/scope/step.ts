import { step } from "@ministryofjustice/hmpps-forge/core/authoring";
import { scopePageBlock } from "./block.js";
import { homepageBannerBlock } from "#src/journeys/helpers/homepageBanner.js";
import { submitCaseNotes } from "#src/journeys/helpers/caseNotes.js";

export const scopeStep = step({
  code: "case-scope",
  path: "/scope",
  title: "Scope",
  reachability: {
    entryWhen: true,
  },
  view: {
    template: "main/forms/case-form.njk",
  },
  blocks: [homepageBannerBlock, scopePageBlock],
  onSubmission: [submitCaseNotes],
});
