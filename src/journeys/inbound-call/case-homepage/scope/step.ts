import { step } from "@ministryofjustice/hmpps-forge/core/authoring";
import { scopePageBlock } from "./block.js";
import {
  homepageBannerBlock,
  submitCaseNotes,
  caseBadgesBlock,
} from "#src/journeys/helpers/components/index.js";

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
  blocks: [homepageBannerBlock, caseBadgesBlock, scopePageBlock],
  onSubmission: [submitCaseNotes],
});
