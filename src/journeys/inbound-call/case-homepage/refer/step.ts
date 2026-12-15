import { step } from "@ministryofjustice/hmpps-forge/core/authoring";
import { referCaseBlock } from "./block.js";
import { homepageBadgesBlock } from "#src/journeys/helpers/homepageBadges.js";
import { homepageBannerBlock } from "#src/journeys/helpers/homepageBanner.js";
import { homepageBadgesBlock } from "#src/journeys/helpers/homepageBadges.js";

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
  blocks: [homepageBadgesBlock, referCaseBlock],
});
