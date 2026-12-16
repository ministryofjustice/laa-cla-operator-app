import {
  step,
  submit,
  Post,
  Condition,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import { scopePageBlock } from "./block.js";
import { homepageBannerBlock } from "#src/journeys/helpers/homepageBanner.js";
import { InboundCallEffects } from "#src/journeys/effects.js";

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
  blocks: [homepageBannerBlock, scopePageBlock],
  onSubmission: [
    submit({
      when: Post("action").match(Condition.Equals("case-notes")),
      validate: true,
      onValid: {
        effects: [InboundCallEffects.saveClientNotes()],
      },
    }),
  ],
});
