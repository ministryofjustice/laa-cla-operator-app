import {
  step,
  submit,
  redirect,
  access,
  Post,
  Condition,
  Format,
  Data,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import { InboundCallEffects } from "#src/journeys/effects.js";
import { clientDetailsBlock } from "./block.js";

// Step 3: Add new client if clicked on "Start a new case"
export const addClientDetailsStep = step({
  code: "client-details",
  path: "add-client-details",
  title: "Client's details",
  data: { backLinkUrl: "/receive-call/search-client" },
  reachability: { entryWhen: true },
  view: { template: "main/forms/form.njk" },
  blocks: [clientDetailsBlock],
  onAccess: [
    access({
      effects: [InboundCallEffects.LoadPersonalDetails()],
    }),
  ],
  onSubmission: [
    submit({
      when: Post("action").match(Condition.Equals("start-eligibility")),
      validate: true,
      onValid: {
        effects: [InboundCallEffects.saveClientDetails()],
        next: [
          redirect({
            goto: Format(
              "/cases/%1/cfe-eligibility/change",
              Data("case.reference"),
            ),
          }),
        ],
      },
    }),
    submit({
      validate: true,
      onValid: {
        effects: [InboundCallEffects.saveClientDetails()],
        next: [redirect({ goto: Format("/case/%1", Data("case.reference")) })],
      },
    }),
  ],
});
