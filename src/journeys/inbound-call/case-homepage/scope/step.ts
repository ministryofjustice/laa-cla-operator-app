import { step } from "@ministryofjustice/hmpps-forge/core/authoring";
import { scopePageBlock } from "./block.js";
import { homepageBannerBlock } from "#src/journeys/helpers/components/homepageBanner.js";
import { homepageBadgesBlock } from "#src/journeys/helpers/components/caseBadges.js";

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
  blocks: [homepageBannerBlock, homepageBadgesBlock, scopePageBlock],
});
