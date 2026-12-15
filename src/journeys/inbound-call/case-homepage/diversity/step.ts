import { step } from "@ministryofjustice/hmpps-forge/core/authoring";
import { diversityBlock } from "./block.js";
import { homepageBadgesBlock } from "#src/journeys/helpers/homepageBadges.js";
import { homepageBannerBlock } from "#src/journeys/helpers/homepageBanner.js";
import { homepageBadgesBlock } from "#src/journeys/helpers/homepageBadges.js";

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
  blocks: [homepageBadgesBlock, diversityBlock],
});
