import {
  step,
  submit,
  Post,
  Condition,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import { referCaseBlock } from "./block.js";
import { homepageBannerBlock } from "#src/journeys/helpers/homepageBanner.js";
import { InboundCallEffects } from "#src/journeys/effects.js";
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
