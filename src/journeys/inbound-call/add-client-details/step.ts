import {
  step,
  submit,
  redirect,
  access,
  Data,
  Format,
  Condition,
  not,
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
      when: Data("case.personal_details").match(Condition.IsRequired()),
      effects: [InboundCallEffects.LoadPersonalDetails()],
    }),
  ],
  onSubmission: [
    submit({
      validate: true,
      onValid: {
        effects: [InboundCallEffects.saveClientDetails()],
        next: [redirect({ goto: Format("/case/%1", Data("case.reference")) })],
      },
    }),
  ],
});
