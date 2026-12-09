import { GovUKRadioInput } from "@ministryofjustice/hmpps-forge/govuk-components";
import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import { Data } from "@ministryofjustice/hmpps-forge/core/authoring";
import { Transformers } from "#src/journeys/transformers.js";


const suspendCaseGroups = {
  discard: "Discard case",
  interrupted: "Case interrupted",
  retained: "Returning client",
  escalation: "Escalation",
}

export const suspendCaseBlocks = CollectionBlock({
  collection: [
    GovUKRadioInput({
        classes: "suspend-case-codes",
        code: "code",
        fieldset: {
            legend: {
            text: "Select a status",
            classes: "govuk-fieldset__legend--s",
            },
        },
        items: Data("eventCodes").pipe(Transformers.SuspendCaseItems()),
    })
  ],
});