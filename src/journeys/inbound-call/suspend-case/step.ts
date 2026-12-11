import {
  step,
  access,
  submit,
  redirect,
  Data,
  Condition,
  Format,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import { suspendCaseBlocks } from "./block.js";
import { InboundCallEffects } from "#src/journeys/effects.js";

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
  blocks: [suspendCaseBlocks],
  onSubmission: [
    submit({
      validate: true,
      onValid: {
        effects: [InboundCallEffects.SuspendCase()],
        next: [
          redirect({
            when: Data("suspendCaseErrorMessage").not.match(
              Condition.IsRequired(),
            ),
            goto: Format("/case/%1", Data("case.reference")),
          }),
        ],
      },
    }),
  ],
});
