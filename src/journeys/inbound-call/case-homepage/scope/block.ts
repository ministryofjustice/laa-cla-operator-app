import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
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
  Transformer,
  and,
  or,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import {
  GovUKBody,
  GovUKButton,
  GovUKDetails,
  GovUKHeading,
  GovUKLinkButton,
} from "@ministryofjustice/hmpps-forge/govuk-components";

const isNotStarted = Data("scopeView").match(Condition.Equals("not-started"));
const isCategorySelection = Data("scopeView").match(
  Condition.Equals("categories"),
);
const categoryName = Item().path("labelHtml");

export const scopePageBlock = CollectionBlock({
  collection: [
    notesBlock,
    caseSubNavigation("scope"),
    GovUKHeading({
      text: "Category of law",
      size: "m",
      visibleWhen: or(isNotStarted, isCategorySelection),
    }),
    GovUKHeading({
      text: "Scope diagnosis",
      size: "m",
      visibleWhen: and(
        Data("scopeView").not.match(Condition.Equals("not-started")),
        Data("scopeView").not.match(Condition.Equals("categories")),
      ),
    }),
    GovUKBody({
      text: "Select a category of law based on the information the client has given you.",
      visibleWhen: or(isNotStarted, isCategorySelection),
    }),
    GovUKBody({
      text: "Create a scope diagnosis to load the available categories and guidance.",
      visibleWhen: isNotStarted,
    }),
    GovUKButton({
      text: "Create scope diagnosis",
      name: "action",
      value: "create-scope-diagnosis",
      visibleWhen: isNotStarted,
    }),
    GovUKBody({
      text: "A scope diagnosis is already in progress for this case. It has not been restarted. Continuing individual category journeys is not available in this proof of concept.",
      visibleWhen: Data("scopeView").match(Condition.Equals("in-progress")),
    }),
    GovUKBody({
      text: "This case already has a completed scope diagnosis. It has not been restarted.",
      visibleWhen: Data("scopeView").match(Condition.Equals("completed")),
    }),
    GovUKBody({
      text: "The saved diagnosis uses a different version of the scoping questions and cannot be continued in this proof of concept. It has not been restarted.",
      visibleWhen: Data("scopeView").match(
        Condition.Equals("version-conflict"),
      ),
    }),
    GovUKBody({
      text: Format(
        "Saved diagnosis status: %1",
        Data("scopeDiagnosis.state").pipe(Transformer.String.EscapeHtml()),
      ),
      visibleWhen: Data("scopeView").match(Condition.Equals("completed")),
    }),
    CollectionBlock({
      visibleWhen: isCategorySelection,
      collection: Data("scopeChoices").each(
        Iterator.Map(
          CollectionBlock({
            collection: [
              GovUKHeading({
                text: Format(
                  '<a class="govuk-link" href="./scope/assessment">%1</a>',
                  categoryName,
                ),
                size: "s",
                classes: "govuk-!-margin-bottom-1",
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
                classes: "govuk-!-margin-bottom-4",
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
    GovUKLinkButton({
      text: "Continue to financial eligibility",
      href: "./financial-eligibility",
    }),
  ],
});
