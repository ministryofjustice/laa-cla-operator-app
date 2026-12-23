import {
  CollectionBlock,
  HtmlBlock,
} from "@ministryofjustice/hmpps-forge/core/components";
import {
  caseSubNavigation,
  notesBlock,
} from "#src/journeys/helpers/components/index.js";
import {
  Data,
  Condition,
  Format,
  Item,
  Iterator,
  Post,
  Self,
  Transformer,
  or,
  validation,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import {
  GovUKBody,
  GovUKButton,
  GovUKDetails,
  GovUKHeading,
  GovUKLinkButton,
  GovUKRadioInput,
} from "@ministryofjustice/hmpps-forge/govuk-components";

const categoryName = Item().path("labelHtml");
const isCategories = Data("scopeView").match(Condition.Equals("categories"));
const isInProgress = Data("scopeView").match(Condition.Equals("in-progress"));
const isCompleted = Data("scopeView").match(Condition.Equals("completed"));
const isConflict = Data("scopeView").match(
  Condition.Equals("version-conflict"),
);

export const scopePageBlock = CollectionBlock({
  collection: [
    notesBlock,
    caseSubNavigation("scope"),
    GovUKHeading({
      text: "Category of law",
      size: "m",
      visibleWhen: isCategories,
    }),
    GovUKHeading({
      text: "Scope diagnosis",
      size: "m",
      visibleWhen: Data("scopeView").not.match(Condition.Equals("categories")),
    }),
    GovUKBody({
      text: "Select a category of law based on the information the client has given you.",
      visibleWhen: isCategories,
    }),
    GovUKBody({
      text: "This scope diagnosis uses a different version of the questions. Start a new scope diagnosis if necessary.",
      visibleWhen: isConflict,
    }),
    CollectionBlock({
      collection: Data("scopeNodes").each(
        Iterator.Map(
          HtmlBlock({
            content: Item().path("html"),
            classes: "govuk-body",
          }),
        ),
      ),
    }),
    GovUKBody({
      text: Format(
        "Category of law: %1",
        Data("scopeCategoryName").pipe(Transformer.String.EscapeHtml()),
      ),
      visibleWhen: Data("scopeCategoryName").match(Condition.IsRequired()),
    }),
    GovUKBody({
      text: Format(
        "Scope result: %1",
        Data("scopeResult").pipe(Transformer.String.EscapeHtml()),
      ),
      visibleWhen: isCompleted,
    }),
    CollectionBlock({
      visibleWhen: isCategories,
      collection: Data("scopeChoices").each(
        Iterator.Map(
          CollectionBlock({
            classes: "govuk-!-margin-bottom-4",
            collection: [
              GovUKHeading({
                text: Format(
                  '<button type="submit" class="govuk-link scope-category-link" name="scopeCategory" value="%1">%2</button>',
                  Item().path("id").pipe(Transformer.String.EscapeHtml()),
                  categoryName,
                ),
                size: "s",
                classes: "govuk-!-margin-bottom-0",
              }),
              GovUKDetails({
                summaryHtml: Format(
                  'Learn more<span class="govuk-visually-hidden"> about %1</span>',
                  categoryName,
                ),
                html: Item().path("helpHtml"),
                visibleWhen: Item()
                  .path("helpHtml")
                  .match(Condition.IsRequired()),
                classes: "govuk-!-margin-top-1 govuk-!-margin-bottom-0",
              }),
            ],
          }),
        ),
      ),
      fallback: [
        GovUKBody({
          text: "No scoping categories are currently available from CLA backend.",
        }),
      ],
    }),
    GovUKRadioInput({
      code: "scopeChoice",
      visibleWhen: isInProgress,
      fieldset: {
        legend: {
          html: Data("scopeQuestion"),
          classes: "govuk-fieldset__legend--m",
        },
      },
      items: Data("scopeChoices").each(
        Iterator.Map({
          value: Item().path("id"),
          html: Item().path("labelHtml"),
          hint: { html: Item().path("helpHtml") },
        }),
      ),
      validWhen: [
        validation({
          condition: or(
            Post("action").not.match(Condition.Equals("scope-next")),
            Self().match(Condition.IsRequired()),
          ),
          message: "Select an answer",
        }),
      ],
    }),
    GovUKButton({
      text: "Next",
      name: "action",
      value: "scope-next",
      visibleWhen: isInProgress,
    }),
    GovUKButton({
      text: "Back",
      name: "action",
      value: "scope-back",
      classes: "govuk-button--secondary",
      visibleWhen: isInProgress,
    }),
    GovUKButton({
      text: "New scope diagnosis",
      name: "action",
      value: "restart-scope",
      classes: "govuk-button--secondary",
      visibleWhen: or(isCompleted, isConflict),
    }),
    GovUKLinkButton({
      text: "Continue to financial eligibility",
      href: "./financial-eligibility",
    }),
  ],
});
