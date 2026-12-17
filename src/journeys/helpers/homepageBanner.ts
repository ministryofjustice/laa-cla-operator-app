import { HtmlBlock } from "@ministryofjustice/hmpps-forge/core/components";
import {
  Condition,
  Data,
  match,
  Transformer,
  Format,
} from "@ministryofjustice/hmpps-forge/core/authoring";

export const homepageBannerBlock = HtmlBlock({
  tag: "div",
  classes: "pageHeaderBanner",
  metadata: { region: "pageHeader" },
  content: [
    HtmlBlock({
      tag: "div",
      classes: "pageHeaderBanner__inner",
      content: [
        HtmlBlock({
          tag: "div",
          classes: "pageHeaderBanner__identity",
          content: [
            HtmlBlock({
              tag: "h1",
              classes: "govuk-heading-l pageHeaderBanner__name",
              content: match(Data("case.full_name"))
                .branch(
                  Condition.IsRequired(),
                  Data("case.full_name").pipe(Transformer.String.EscapeHtml()),
                )
                .otherwise(""),
            }),
            HtmlBlock({
              tag: "span",
              classes:
                "pageHeaderBanner__ref govuk-body govuk-!-margin-bottom-0",
              content: match(Data("case.reference"))
                .branch(
                  Condition.IsRequired(),
                  Data("case.reference").pipe(Transformer.String.EscapeHtml()),
                )
                .otherwise(""),
            }),
          ],
        }),
        HtmlBlock({
          tag: "div",
          classes: "govuk-button-group pageHeaderBanner__actions",
          content: Format(
            `
            <a href="/case/%1/suspend" role="button" draggable="false" class="govuk-button govuk-button--secondary" data-module="govuk-button">Edit case status</a>
            <a href="#" role="button" draggable="false" class="govuk-button govuk-button--secondary" data-module="govuk-button">Arrange callback</a>
            <a href="#" role="button" draggable="false" class="govuk-button govuk-button--secondary" data-module="govuk-button">Signpost to other help</a>
          `,
            Data("case.reference"),
          ),
        }),
      ],
    }),
  ],
});
