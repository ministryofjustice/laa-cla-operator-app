import { step } from "@ministryofjustice/hmpps-forge/core/authoring";
import { caseHistoryBlock } from "./block.js";
import { homepageBadgesBlock } from "#src/journeys/helpers/homepageBadges.js";

export const caseHistoryStep = step({
  code: "case-history",
  path: "/case-history",
  title: "Case history",
  reachability: {
    entryWhen: true,
  },
  view: {
    template: "main/case-homepage.njk",
  },
  blocks: [homepageBadgesBlock, caseHistoryBlock],
});
