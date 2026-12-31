import {
  Data,
  Condition,
  Format,
  not,
  Item,
  Iterator,
  Self,
  validation,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import {
  CollectionBlock,
  HtmlBlock,
} from "@ministryofjustice/hmpps-forge/core/components";
import {
  GovUKButton,
  GovUKRadioInput,
  GovUKSummaryList,
  GovUKTextInput,
  GovUKCheckboxInput,
} from "@ministryofjustice/hmpps-forge/govuk-components";
import {
  notesBlock,
  caseSubNavigation,
} from "#src/journeys/helpers/components/index.js";

const MINIMUM_PROVIDERS_FOR_MULTIPLE = 2;
const singleProviderBlock = CollectionBlock({
  visibleWhen: Data("suggestedProviders.suitable_providers.length").match(
    Condition.Number.LessThan(MINIMUM_PROVIDERS_FOR_MULTIPLE),
  ),
  collection: [
    GovUKSummaryList({
      card: {
        title: { text: Data("suggestedProviders.suggested_provider.name") },
      },
      rows: [
        {
          key: { text: "Public number" },
          value: {
            text: Data(
              "suggestedProviders.suggested_provider.telephone_frontdoor",
            ),
          },
        },
        {
          key: { text: "Direct number" },
          value: {
            text: Data(
              "suggestedProviders.suggested_provider.telephone_backdoor",
            ),
          },
        },
      ],
    }),
  ],
});

const multipleProviders = CollectionBlock({
  visibleWhen: Data("suggestedProviders.suitable_providers.length").match(
    Condition.Number.GreaterThanOrEqual(MINIMUM_PROVIDERS_FOR_MULTIPLE),
  ),
  collection: [
    HtmlBlock({
      tag: "div",
      classes: "govuk-grid-row suggested-provider",
      content: Format(
        `
        <h4 class="govuk-heading-s govuk-!-padding-left-0 govuk-grid-column-one-half">Provider automatically allocated</h4>
        <p class="govuk-body govuk-grid-column-one-half">%1</p>
        `,
        Data("suggestedProviders.suggested_provider.name"),
      ),
    }),
    HtmlBlock({
      tag: "hr",
      classes:
        "govuk-section-break govuk-section-break--visible govuk-!-margin-bottom-7",
    }),
    GovUKRadioInput({
      fieldset: {
        legend: {
          text: "Refer the case to this provider?",
          classes: "govuk-fieldset__legend--s",
        },
      },
      code: "selectedProvider",
      defaultValue: Data("suggestedProviders.suggested_provider.id"),
      items: Data("referralProviders").each(
        Iterator.Map({
          value: Item().path("id"),
          text: Format(
            "%1, refer the case to %2",
            Item().path("prefix"),
            Item().path("name"),
          ),
          block: CollectionBlock({
            collection: [
              HtmlBlock({
                tag: "div",
                content: Format(
                  `<p class="govuk-body govuk-!-margin-0">Public number: %1</p>
             <p class="govuk-body">Direct number: %2</p>`,
                  Item().path("telephone_frontdoor"),
                  Item().path("telephone_backdoor"),
                ),
              }),
              GovUKTextInput({
                visibleWhen: Item()
                  .path("suggested")
                  .match(Condition.Equals(false)),
                code: Format("provider_note_%1", Item().path("id")),
                classes: "govuk-!-width-two-thirds",
                label: {
                  text: "Reason for selecting another provider (optional)",
                  classes: "govuk-label--s",
                },
              }),
            ],
          }),
        }),
      ),
      validWhen: [
        validation({
          condition: Self().match(Condition.IsRequired()),
          message: "Please select a provider",
        }),
      ],
    }),
    GovUKCheckboxInput({
      code: "spor",
      fieldset: {
        legend: {
          text: "Note to provider",
          classes: "govuk-fieldset__legend--s",
        },
      },
      items: [
        {
          value: "SPOR",
          text: "Uncertainty about scope or eligibility - please review",
        },
      ],
    }),
  ],
});

const referForms = CollectionBlock({
  visibleWhen: not(Data("case.provider").match(Condition.IsRequired())),
  collection: [
    HtmlBlock({
      tag: "div",
      classes: "govuk-inset-text taking-call-inset govuk-!-margin-bottom-7",
      content: `
      <p class="govuk-body">“Based on what you have told me today, I can put you through to a civil legal advice specialist provider – they’ll check what you have told me and assess whether our service is right for you.</p>
      <p class="govuk-body">“If you qualify for legal aid you’ll need to provide proof of your financial circumstances to the specialist.</p>
      <p class="govuk-body">“If they do take on your case, they’ll provide you legal advice remotely via email, letters and phone calls until the conclusion of your case. You won’t be able to get advice from any other legal aid providers on this issue.</p>
      <p class="govuk-body">“Is it ok to transfer you to a civil legal advice specialist provider?</p>
      <p class="govuk-body">“Is there anything else we can help you with today?</p>
      <p class="govuk-body">If you need further help please call us back. We’re open 9am to 8pm, Monday to Friday and 9am to 12:30pm on Saturdays.”</p>
      `,
    }),
    singleProviderBlock,
    multipleProviders,
    HtmlBlock({
      tag: "input",
      attributes: {
        type: "hidden",
        name: "suggested_provider",
        value: Data("suggestedProviders.suggested_provider.id"),
      },
    }),
    GovUKButton({
      text: "Refer case",
      value: "assign",
    }),
  ],
});

const selectedProvider = CollectionBlock({
  visibleWhen: Data("selectedProvider").match(Condition.IsRequired()),
  collection: [
    GovUKSummaryList({
      card: {
        title: { text: Data("selectedProvider.name") },
      },
      rows: [
        {
          key: { text: "Public number" },
          value: {
            text: Data("selectedProvider.telephone_frontdoor"),
          },
        },
        {
          key: { text: "Direct number" },
          value: {
            text: Data("selectedProvider.telephone_backdoor"),
          },
        },
      ],
    }),
  ],
});
export const referCaseBlock = CollectionBlock({
  collection: [
    notesBlock,
    caseSubNavigation("refer"),
    referForms,
    selectedProvider,
  ],
});
