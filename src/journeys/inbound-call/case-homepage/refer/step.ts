import {
  step,
  access,
  submit,
  Post,
  Condition,
  redirect,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import { referCaseBlock } from "./block.js";
import {
  caseBadgesBlock,
  homepageBannerBlock,
  submitCaseNotes,
  caseLogsComponent,
} from "#src/journeys/helpers/components/index.js";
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
  onAccess: [
    access({ effects: [InboundCallEffects.LoadSuggestedProviders()] }),
  ],
  blocks: [
    homepageBannerBlock,
    caseBadgesBlock,
    caseLogsComponent,
    referCaseBlock,
  ],
  onSubmission: [
    submitCaseNotes,
    submit({
      when: Post("action").match(Condition.Equals("assign")),
      onValid: {
        effects: [InboundCallEffects.AssignProvider()],
        next: [redirect({ goto: "/" })],
      },
    }),
  ],
});
