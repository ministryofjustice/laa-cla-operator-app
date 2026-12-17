import { step } from "@ministryofjustice/hmpps-forge/core/authoring";
import { diversityBlock } from "./block.js";
import {
  caseBadgesBlock,
  homepageBannerBlock,
  submitCaseNotes,
} from "#src/journeys/helpers/components/index.js";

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
  blocks: [homepageBannerBlock, caseBadgesBlock, diversityBlock],
  onSubmission: [submitCaseNotes],
});
