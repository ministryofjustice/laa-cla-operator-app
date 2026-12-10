import {
  GovUKRadioInput,
  GovUKTextareaInput,
  GovUKButton,
} from "@ministryofjustice/hmpps-forge/govuk-components";
import {
  CollectionBlock,
  HtmlBlock,
} from "@ministryofjustice/hmpps-forge/core/components";
import {
  Data,
  Format,
  validation,
  Condition,
  Self,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import { Transformers } from "#src/journeys/transformers.js";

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
      validWhen: [
        validation({
          condition: Self().match(Condition.IsRequired()),
          message: "Select a status",
        }),
      ],
    }),
    GovUKTextareaInput({
      code: "notes",
      label: {
        text: "Additional information (optional)",
        classes: "govuk-label--s",
      },
    }),
    GovUKButton({
      text: "Submit",
    }),
    HtmlBlock({
      content: Format(
        "<a class='govuk-link' href='/case/%1'>Cancel</a>",
        Data("case.reference"),
      ),
    }),
  ],
});
