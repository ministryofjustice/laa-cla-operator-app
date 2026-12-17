import { step } from "@ministryofjustice/hmpps-forge/core/authoring";
import { diversityBlock } from "./block.js";
import { homepageBannerBlock } from "#src/journeys/helpers/components/homepageBanner.js";
import { homepageBadgesBlock } from "#src/journeys/helpers/components/caseBadges.js";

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
  blocks: [homepageBannerBlock, homepageBadgesBlock, diversityBlock],
});
