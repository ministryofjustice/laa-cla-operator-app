import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import {
  GovUKButton,
  GovUKTextareaInput,
} from "@ministryofjustice/hmpps-forge/govuk-components";

export const notesBlock = CollectionBlock({
    metadata: { region: "pageHeader" },
  collection: [
    GovUKTextareaInput({
      code: "clientNotes",
      hint: "Notepad",
      rows: "8",
    }),

    GovUKButton({ 
        text: "Save Notes",
        name: "action",
        value: "case-notes"
    }),
  ],
});