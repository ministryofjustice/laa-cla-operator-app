import {
  step,
  submit,
  Post,
  Condition,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import { diversityBlock } from "./block.js";
import { homepageBannerBlock } from "#src/journeys/helpers/homepageBanner.js";
import { InboundCallEffects } from "#src/journeys/effects.js";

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
