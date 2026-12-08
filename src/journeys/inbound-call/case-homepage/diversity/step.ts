import { step } from "@ministryofjustice/hmpps-forge/core/authoring";
import { diversityBlock } from "./block.js";

export const diversityStep = step({
  code: "diversity",
  path: "/diversity",
  title: "Diversity",

  reachability: {
    entryWhen: true,
  },

  view: {
    template: "main/case-homepage.njk",
  },

  blocks: [diversityBlock],
});
