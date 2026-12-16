import {
  step,
  Post,
  Condition,
  submit,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import { financialEligibilityBlock } from "./block.js";
import { homepageBannerBlock } from "#src/journeys/helpers/homepageBanner.js";
import { InboundCallEffects } from "#src/journeys/effects.js";

export const financialEligibilityStep = step({
  code: "financial-eligibility",
  path: "/financial-eligibility",
  title: "Financial eligibility",
  reachability: {
    entryWhen: true,
  },
  view: {
    template: "main/forms/case-form.njk",
  },
  blocks: [homepageBannerBlock, financialEligibilityBlock],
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
