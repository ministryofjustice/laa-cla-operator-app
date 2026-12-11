import { step } from "@ministryofjustice/hmpps-forge/core/authoring";
import { scopePageBlock } from "./block.js";

export const scopeStep = step({
  code: "case-scope",
  path: "/scope",
  title: "Scope",
  reachability: {
    entryWhen: true,
  },
  view: {
    template: "main/case-homepage.njk",
  },
  blocks: [scopePageBlock],
});
