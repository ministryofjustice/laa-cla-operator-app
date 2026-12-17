import { step } from "@ministryofjustice/hmpps-forge/core/authoring";
import { caseHistoryBlock } from "./block.js";
import {
  homepageBannerBlock,
  caseBadgesBlock,
} from "#src/journeys/helpers/components/index.js";

export const caseHistoryStep = step({
  code: "case-history",
  path: "/case-history",
  title: "Case history",
  reachability: {
    entryWhen: true,
  },
  view: {
    template: "main/forms/case-form.njk",
  },
  blocks: [homepageBannerBlock, caseBadgesBlock, caseHistoryBlock],
});
