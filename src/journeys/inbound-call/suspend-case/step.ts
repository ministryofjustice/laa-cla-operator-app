import {
  step,
  access,
  submit,
  redirect,
  Data,
  Condition,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import { suspendCaseBlocks } from "./block.js";
import { InboundCallEffects } from "#src/journeys/effects.js";
import { homepageBannerBlock } from "#src/journeys/helpers/components/homepageBanner.js";

export const suspendCaseStep = step({
  code: "suspend-case",
  path: "suspend",
  title: "Edit case status",
  reachability: { entryWhen: true },
  view: {
    template: "main/forms/case-form.njk",
  },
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
  blocks: [homepageBannerBlock, suspendCaseBlocks],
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
            goto: "/",
          }),
        ],
      },
    }),
  ],
});
