import { step } from "@ministryofjustice/hmpps-forge/core/authoring";
import { referCaseBlock } from "./block.js";

export const referCaseStep = step({
  code: "refer",
  path: "/refer",
  title: "Refer case",
  reachability: {
    entryWhen: true,
  },
  view: {
    template: "main/case-homepage.njk",
  },
  blocks: [referCaseBlock],
});
