import { step } from "@ministryofjustice/hmpps-forge/core/authoring";
import { referCaseBlock } from "./block.js";
import {
  caseBadgesBlock,
  homepageBannerBlock,
  submitCaseNotes,
} from "#src/journeys/helpers/components/index.js";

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
  blocks: [homepageBannerBlock, caseBadgesBlock, referCaseBlock],
  onSubmission: [submitCaseNotes],
});
