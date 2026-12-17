import { step } from "@ministryofjustice/hmpps-forge/core/authoring";
import { caseHistoryBlock } from "./block.js";
import { homepageBannerBlock } from "#src/journeys/helpers/components/homepageBanner.js";
import { homepageBadgesBlock } from "#src/journeys/helpers/components/caseBadges.js";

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
  blocks: [homepageBannerBlock, homepageBadgesBlock, caseHistoryBlock],
});
