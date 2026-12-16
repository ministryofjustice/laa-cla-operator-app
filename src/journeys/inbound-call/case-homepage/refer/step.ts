import { step } from "@ministryofjustice/hmpps-forge/core/authoring";
import { referCaseBlock } from "./block.js";
import { homepageBannerBlock } from "#src/journeys/helpers/homepageBanner.js";

import { submitCaseNotes } from "#src/journeys/helpers/caseNotes.js";
export const referCaseStep = step({
  code: "refer",
  path: "/refer",
  title: "Refer case",
  reachability: {
    entryWhen: true,
  },
  view: {
    template: "main/forms/case-form.njk",
  },
  blocks: [homepageBannerBlock, referCaseBlock],
  onSubmission: [submitCaseNotes],
});
