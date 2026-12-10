import {
  step,
  access,
  submit,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import { suspendCaseBlocks } from "./block.js";
import { InboundCallEffects } from "#src/journeys/effects.js";

// Step 3: Add new client if clicked on "Start a new case"
export const suspendCaseStep = step({
  code: "suspend-case",
  path: "suspend",
  title: "Edit case status",
  reachability: { entryWhen: true },
  onAccess: [
    access({
      effects: [
        InboundCallEffects.LoadEventCodes({
          eventKey: "suspend_case",
          excludeEventCodes: ["MRNB", "MRCC"],
        }),
      ],
    }),
  ],
  //   view: { template: "main/form.njk" },
  blocks: [suspendCaseBlocks],
  onSubmission: [
    submit({
      validate: true,
    }),
  ],
});
