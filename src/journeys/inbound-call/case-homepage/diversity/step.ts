import { step } from "@ministryofjustice/hmpps-forge/core/authoring";
import { diversityBlock } from "./block.js";
import { homepageBannerBlock } from "#src/journeys/helpers/homepageBanner.js";
import { submitCaseNotes } from "#src/journeys/helpers/caseNotes.js";

export const diversityStep = step({
  code: "diversity",
  path: "/diversity",
  title: "Diversity",
  reachability: {
    entryWhen: true,
  },
  view: {
    template: "main/forms/case-form.njk",
  },
  blocks: [homepageBannerBlock, diversityBlock],
  onSubmission: [submitCaseNotes],
});
