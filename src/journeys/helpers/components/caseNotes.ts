import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import {
  GovUKButton,
  GovUKTextareaInput,
} from "@ministryofjustice/hmpps-forge/govuk-components";
import {
  Post,
  Condition,
  submit,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import { InboundCallEffects } from "#src/journeys/effects.js";

export const notesBlock = CollectionBlock({
  metadata: { region: "pageHeader" },
  collection: [
    GovUKTextareaInput({
      code: "clientNotes",
      label: "Notepad",
      rows: "8",
    }),

    GovUKButton({
      text: "Save Notes",
      name: "action",
      value: "case-notes",
    }),
  ],
});

export const submitCaseNotes = submit({
  when: Post("action").match(Condition.Equals("case-notes")),
  validate: true,
  onValid: {
    effects: [InboundCallEffects.SaveClientNotes()],
  },
});
