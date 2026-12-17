import { step } from "@ministryofjustice/hmpps-forge/core/authoring";
import { referCaseBlock } from "./block.js";
import { homepageBannerBlock } from "#src/journeys/helpers/components/homepageBanner.js";
import { homepageBadgesBlock } from "#src/journeys/helpers/components/caseBadges.js";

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
  blocks: [homepageBannerBlock, homepageBadgesBlock, referCaseBlock],
});
