import {
  access,
  Condition,
  Data,
  Format,
  Item,
  Iterator,
  Params,
  redirect,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import {
  CollectionBlock,
  HtmlBlock,
} from "@ministryofjustice/hmpps-forge/core/components";
import {
  GovUKBody,
  GovUKDetails,
  GovUKHeading,
  GovUKPanel,
  GovUKSummaryList,
} from "@ministryofjustice/hmpps-forge/govuk-components";
import { step, type StepDefinition } from "../authoring.js";
import { FinancialEligibilityEffects } from "../effects.js";

export const submissionReadyStep: StepDefinition = step({
  code: "submission-ready",
  path: "/submission-ready",
  title: "Submission ready",
  reachability: { entryWhen: true },
  blocks: [
    HtmlBlock({
      tag: "div",
      classes: "cfe-result-content",
      content: [
        GovUKHeading({ text: "Financial eligibility result", size: "l" }),
        GovUKPanel({
          titleText: Data("cfeOverallResult"),
          headingLevel: 2,
          text: "This result has not been saved to the case. It is held in this session only.",
        }),
        GovUKHeading({
          text: "Your client's key eligibility totals",
          size: "m",
        }),
        HtmlBlock({
          tag: "div",
          classes: "cfe-summary-box-holder",
          content: [
            CollectionBlock({
              collection: Data("cfeSummaryTotals").each(
                Iterator.Map([
                  HtmlBlock({
                    tag: "div",
                    classes: Format(
                      "cfe-summary-box cfe-summary-box--%1",
                      Item().path("status"),
                    ),
                    content: [
                      GovUKBody({
                        text: Item().path("label"),
                        classes: "govuk-body-l govuk-!-margin-bottom-1",
                      }),
                      GovUKHeading({
                        text: Item().path("amount"),
                        size: "m",
                        classes: "govuk-!-margin-bottom-0",
                      }),
                      GovUKBody({
                        text: "Ineligible",
                        classes: "govuk-!-margin-top-1 govuk-!-margin-bottom-0",
                        visibleWhen: Item().path("status").match(
                          Condition.Equals("ineligible"),
                        ),
                      }),
                    ],
                  }),
                ]),
              ),
            }),
          ],
        }),
        GovUKHeading({
          text: "How we calculated your client's financial eligibility",
          size: "m",
        }),
        CollectionBlock({
          collection: Data("cfeBreakdown").each(
            Iterator.Map([
              GovUKDetails({
                summaryText: Item().path("section"),
                content: [
                  CollectionBlock({
                    collection: Item()
                      .path("items")
                      .each(
                        Iterator.Map([
                          GovUKSummaryList({
                            rows: [
                              {
                                key: { text: Item().path("label") },
                                value: { text: Item().path("amount") },
                              },
                            ],
                          }),
                        ]),
                      ),
                  }),
                ],
              }),
            ]),
          ),
        }),
        GovUKDetails({
          summaryText: "Remarks and reasons",
          content: [
            CollectionBlock({
              collection: Data("cfeRemarks").each(
                Iterator.Map([
                  GovUKSummaryList({
                    rows: [
                      {
                        key: { text: Item().path("label") },
                        value: { text: Item().path("detail") },
                      },
                    ],
                  }),
                ]),
              ),
            }),
          ],
        }),
        GovUKDetails({
          summaryText: "Inspect CFE request and response",
          visibleWhen: Data("cfeInspectionEnabled").match(
            Condition.Equals(true),
          ),
          content: [
            GovUKHeading({ text: "Request", size: "s" }),
            GovUKBody({ text: Data("cfeRequestJson") }),
            GovUKHeading({ text: "Response", size: "s" }),
            GovUKBody({ text: Data("cfeResponseJson") }),
          ],
        }),
      ],
    }),
    HtmlBlock({
      tag: "div",
      classes: "govuk-button-group",
      content: [
        HtmlBlock({
          tag: "a",
          classes: "govuk-button",
          attributes: {
            href: [
              Format(
                "/cases/%1/cfe-eligibility/change/check-answers",
                Params("caseId"),
              ),
            ],
          },
          content: "Return to check your answers",
        }),
        HtmlBlock({
          tag: "a",
          classes: "govuk-button",
          attributes: {
            href: [Format("/case/%1/diversity", Params("caseId"))],
          },
          content: "Continue to diversity",
        }),
        HtmlBlock({
          tag: "a",
          classes: "govuk-button govuk-button--secondary",
          attributes: {
            href: [Format("/case/%1/client-details", Params("caseId"))],
          },
          content: "Return to case details",
        }),
      ],
    }),
  ],
  onAccess: [
    access({
      effects: [FinancialEligibilityEffects.CheckPreparedSubmission()],
      next: [
        redirect({
          when: Data("preparedSubmissionExists").not.match(
            Condition.Equals(true),
          ),
          goto: "check-answers",
        }),
      ],
    }),
  ],
});
