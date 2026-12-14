import {
  GovUKRadioInput,
  GovUKTextareaInput,
  GovUKButton,
  GovUKButtonGroup,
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
  Transformer,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import { Transformers } from "#src/journeys/transformers.js";

export const suspendCaseBlocks = CollectionBlock({
  collection: [
    HtmlBlock({
      classes: "govuk-error-summary",
      attributes: { role: "alert" },
      visibleWhen: Data("suspendCaseErrorMessage").match(
        Condition.IsRequired(),
      ),
      content: Format(
        `
    <h2 class="govuk-error-summary__title">There is a problem</h2>
    <div class="govuk-error-summary__body">
      <p>%1</p>
    </div>
  `,
        Data("suspendCaseErrorMessage").pipe(Transformer.String.EscapeHtml()),
      ),
    }),
    GovUKRadioInput({
      classes: "suspend-case-codes",
      code: "code",
      fieldset: {
        legend: {
          text: "Select a status",
          classes: "govuk-fieldset__legend--s",
        },
      },
      items: Data("eventCodes").pipe(
        Transformers.SuspendCaseItems(Data("case")),
      ),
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
    GovUKButtonGroup({
      buttons: [
        GovUKButton({
          text: "Submit",
        }),
        HtmlBlock({
          tag: "a",
          attributes: {
            class: "govuk-link",
            href: Format("/case/%1", Data("case.reference")),
          },
          content: "Cancel",
        }),
      ],
    }),
  ],
});
