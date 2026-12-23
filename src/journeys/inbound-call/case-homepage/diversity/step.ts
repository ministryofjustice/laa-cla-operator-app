import {
  step,
  submit,
  Condition,
  Post,
  access,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import { diversityBlock } from "./block.js";
import {
  caseBadgesBlock,
  caseLogsComponent,
  homepageBannerBlock,
  submitCaseNotes,
} from "#src/journeys/helpers/components/index.js";
import { InboundCallEffects } from "#src/journeys/effects.js";

export const diversityStep = step({
  code: "diversity",
  path: "/diversity",
  title: "Client’s diversity data",
  onAccess: [
    access({ effects: [InboundCallEffects.InitializeDiversityData()] }),
  ],
  reachability: {
    entryWhen: true,
  },
  view: {
    template: "main/forms/case-form.njk",
  },
  blocks: [
    homepageBannerBlock,
    caseBadgesBlock,
    caseLogsComponent,
    diversityBlock,
  ],
  onSubmission: [
    submitCaseNotes,
    submit({
      when: Post("action").match(Condition.Equals("continue")),
      validate: true,
      onValid: {
        effects: [InboundCallEffects.SaveDiversityData()],
      },
    }),
    submit({
      when: Post("action").match(Condition.String.StartsWith("skip")),
      validate: false,
      onValid: {
        effects: [InboundCallEffects.SaveDiversityData()],
      },
    }),
  ],
});
