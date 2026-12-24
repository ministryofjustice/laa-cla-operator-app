import {
  CollectionBlock,
  HtmlBlock,
} from "@ministryofjustice/hmpps-forge/core/components";
import {
  GovUKRadioInput,
  GovUKButton,
  GovUKButtonGroup,
  GovUKSummaryList,
  GovUKLinkButton,
} from "@ministryofjustice/hmpps-forge/govuk-components";
import {
  notesBlock,
  caseSubNavigation,
} from "#src/journeys/helpers/components/index.js";
import {
  Condition,
  Self,
  validation,
  Data,
  and,
  not,
  Format,
  Session,
  or,
  Post,
  Answer,
  match,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import { MOJAlert } from "@ministryofjustice/hmpps-forge/moj-components";

const genderBlock = CollectionBlock({
  visibleWhen: Data("diversity.question").match(Condition.Equals("gender")),
  collection: [
    HtmlBlock({
      tag: "div",
      classes: "govuk-inset-text taking-call-inset govuk-!-margin-bottom-7",
      content: `
      <p class="govuk-body">“Before I transfer you through, can I ask some diversity questions?”</p>
      <p class="govuk-body">The information you provide will be visible to the specialist provider I transfer you to. We use the data we collect to monitor the service we provide. In doing so your answers will be treated confidentially.</p>
      <p class="govuk-body">The first category is gender.”</p>
      <p class="govuk-body">If they do not wish to answer, select ‘Prefer not to say’.</p>
      `,
    }),
    GovUKRadioInput({
      code: "gender",
      fieldset: {
        legend: {
          text: "Which of the following best describes your gender?",
          isPageHeading: true,
          classes: "govuk-fieldset__legend--m",
        },
      },
      items: [
        { value: "Male", text: "Male" },
        { value: "Female", text: "Female" },
        { divider: "or" },
        { value: "Prefer not to say", text: "Prefer not to say" },
      ],
      dependentWhen: Data("diversity.question").match(
        Condition.Equals("gender"),
      ),
      validWhen: [
        validation({
          condition: Self().match(Condition.IsRequired()),
          message: "Please select your gender",
        }),
      ],
    }),
  ],
});

const ethnicityBlock = CollectionBlock({
  visibleWhen: Data("diversity.question").match(Condition.Equals("ethnicity")),
  collection: [
    HtmlBlock({
      tag: "div",
      classes: "govuk-inset-text taking-call-inset govuk-!-margin-bottom-7",
      content: `
      <p class="govuk-body">If client has trouble answering, ask: “Can you tell me which of these options best describes your ethnicity?” and read out the options. </p>
      <p class="govuk-body">If their ethnicity is not on the list, select ‘Other ethnicity’.</p>
      <p class="govuk-body">If they do not wish to answer, select ‘Prefer not to say’. </p>
      `,
    }),
    GovUKRadioInput({
      code: "ethnicity",
      fieldset: {
        legend: {
          text: "What is your ethnicity?",
          isPageHeading: true,
          classes: "govuk-fieldset__legend--m",
        },
      },
      items: [
        {
          value: "Asian or Asian British Bangladeshi",
          text: "Asian or Asian British: Bangladeshi",
        },
        {
          value: "Asian or Asian British Indian",
          text: "Asian or Asian British: Indian",
        },
        {
          value: "Asian or Asian British Pakistani",
          text: "Asian or Asian British: Pakistani",
        },

        {
          value: "Black or Black British Caribbean",
          text: "Black or Black British: Caribbean",
        },
        {
          value: "Black or Black British African",
          text: "Black or Black British: African",
        },
        {
          value: "Black or Black British Other",
          text: "Black or Black British: Other",
        },

        { value: "Chinese", text: "Chinese" },
        { value: "Gypsy/Traveller", text: "Gypsy/Traveller" },

        { value: "Mixed White and Asian", text: "Mixed: White and Asian" },
        {
          value: "Mixed White and Black African",
          text: "Mixed: White and Black African",
        },
        {
          value: "Mixed White and Black Caribbean",
          text: "Mixed: White and Black Caribbean",
        },
        { value: "Mixed Other", text: "Mixed: Other" },

        { value: "White British", text: "White: British" },
        { value: "White Irish", text: "White: Irish" },

        { value: "Other", text: "Other ethnicity" },
        { divider: "or" },
        { value: "Prefer not to say", text: "Prefer not to say" },
      ],
      dependentWhen: Post("question").match(Condition.Equals("ethnicity")),
      validWhen: [
        validation({
          condition: Self().match(Condition.IsRequired()),
          message: "Please select your ethnicity",
        }),
      ],
    }),
  ],
});

const disabilityBlock = CollectionBlock({
  visibleWhen: Data("diversity.question").match(Condition.Equals("disability")),
  collection: [
    HtmlBlock({
      tag: "div",
      classes: "govuk-inset-text taking-call-inset govuk-!-margin-bottom-7",
      content: `
      <p class="govuk-body">If client answers “Yes”, ask: “What is your disability?”</p>
      <p class="govuk-body">If they have trouble answering, say: “Which of the following best describes your disability? If more than one applies, choose the one that best fits your situation.” and then read out all the options. </p>
      <p class="govuk-body">If their disability is not on the list, select ‘Other disability’.</p>
      <p class="govuk-body">If they do not wish to answer, select ‘Prefer not to say’. </p>
      `,
    }),
    GovUKRadioInput({
      code: "disability",
      fieldset: {
        legend: {
          text: "Do you consider yourself to have a disability?",
          isPageHeading: true,
          classes: "govuk-fieldset__legend--m",
        },
      },
      items: [
        { value: "NCD - Not Considered Disabled", text: "No" },
        { divider: "or" },
        { value: "BLI - Blind", text: "Blind" },
        { value: "DEA - Deaf", text: "Deaf" },
        { value: "HEA - Hearing impaired", text: "Hearing impairment" },
        {
          value: "LDD - Learning Disability/Difficulty",
          text: "Learning disability or learning difficulty",
        },
        {
          value: "ILL - Long-Standing Illness Or Health Condition",
          text: "Long-term illness or long-term health condition",
        },
        {
          value: "MHC - Mental Health Condition",
          text: "Mental health condition",
        },
        { value: "MOB - Mobility impairment", text: "Mobility impairment" },
        { value: "VIS - Visually impaired", text: "Visual impairment" },
        { value: "UKN - Unknown", text: "Unknown" },
        { value: "OTH - Other", text: "Other disability" },
        { divider: "or" },
        { value: "PNS - Prefer not to say", text: "Prefer not to say" },
      ],
      dependentWhen: Data("diversity.question").match(
        Condition.Equals("disability"),
      ),
      validWhen: [
        validation({
          condition: Self().match(Condition.IsRequired()),
          message: "Please select an option",
        }),
      ],
    }),
  ],
});

const reviewBlock = CollectionBlock({
  visibleWhen: and(
    Data("diversity.question").match(Condition.Equals("review")),
    not(Data("diversityCompleted").match(Condition.IsRequired())),
  ),
  collection: [
    HtmlBlock({
      tag: "div",
      classes: "govuk-inset-text taking-call-inset govuk-!-margin-bottom-7",
      content: `
      <p class="govuk-body">Thank the client for providing their answers.</p>
      <p class="govuk-body">After you select ‘submit’ below, you cannot view or change the answers.</p>
      `,
    }),
  ],
});

const diversityForms = CollectionBlock({
  visibleWhen: and(
    not(Data("personalDetails.has_diversity").match(Condition.Equals(true))),
    Data("case.personal_details").match(Condition.IsRequired()),
    not(Data("diversityCompleted").match(Condition.IsRequired())),
  ),
  collection: [
    GovUKSummaryList({
      rows: [
        {
          key: { text: "Gender" },
          value: { text: Session("forms.diversity.gender") ?? "Not answered" },
          visibleWhen: Session("forms.diversity.gender").match(
            Condition.IsRequired(),
          ),
          actions: {
            items: [
              {
                href: Format(
                  "/case/%1/diversity?question=gender",
                  Data("case.reference"),
                ),
                text: "Change",
              },
            ],
          },
        },
        {
          key: { text: "Ethnicity" },
          value: { text: Session("forms.diversity.ethnicity") },
          visibleWhen: Session("forms.diversity.ethnicity").match(
            Condition.IsRequired(),
          ),
          actions: {
            items: [
              {
                href: Format(
                  "/case/%1/diversity?question=ethnicity",
                  Data("case.reference"),
                ),
                text: "Change",
              },
            ],
          },
        },
        {
          key: { text: "Disability" },
          value: { text: Session("forms.diversity.disability") },
          visibleWhen: Session("forms.diversity.disability").match(
            Condition.IsRequired(),
          ),
          actions: {
            items: [
              {
                href: Format(
                  "/case/%1/diversity?question=disability",
                  Data("case.reference"),
                ),
                text: "Change",
              },
            ],
          },
        },
      ],
    }),
    genderBlock,
    ethnicityBlock,
    disabilityBlock,
    reviewBlock,
    HtmlBlock({
      tag: "input",
      attributes: {
        type: "hidden",
        name: "question",
        value: Data("diversity.question"),
      },
    }),
    GovUKButtonGroup({
      buttons: [
        GovUKButton({
          text: match(Data("diversity.question"))
            .branch(Condition.Equals("review"), "Submit")
            .otherwise("Continue"),
          value: "continue",
        }),
        HtmlBlock({
          visibleWhen: not(
            Data("diversity.question").match(Condition.Equals("review")),
          ),
          tag: "button",
          attributes: {
            type: "submit",
            name: "action",
            value: "skip",
            class: "govuk-link skip-question",
          },
          content: "Skip this question",
        }),
      ],
    }),
  ],
});

const prerequisiteWarning = CollectionBlock({
  visibleWhen: not(Data("case.personal_details").match(Condition.IsRequired())),
  collection: [
    HtmlBlock({
      tag: "p",
      classes: "govuk-warning-text",
      content: "Please add client details first",
    }),
  ],
});

const successBlock = CollectionBlock({
  visibleWhen: Data("diversityCompleted").match(Condition.IsRequired()),
  collection: [
    MOJAlert({
      alertVariant: "success",
      title: "",
      text: "Diversity data submitted and stored.",
    }),
    GovUKLinkButton({
      text: "Continue to referral",
      href: Format("/case/%1/refer", Data("case.reference")),
    }),
  ],
});
const existingDiversityDataBlock = CollectionBlock({
  visibleWhen: Data("personalDetails.has_diversity").match(
    Condition.Equals(true),
  ),
  collection: [
    MOJAlert({
      alertVariant: "info",
      title: "",
      text: "Diversity data has been submitted for this case.",
    }),
  ],
});

export const diversityBlock = CollectionBlock({
  visibleWhen: Data("diversity.question").match(Condition.IsRequired()),
  collection: [
    notesBlock,
    caseSubNavigation("diversity"),
    HtmlBlock({
      tag: "h2",
      classes: "govuk-heading-l",
      content: "Client's diversity data",
    }),
    diversityForms,
    prerequisiteWarning,
    successBlock,
    existingDiversityDataBlock,
  ],
});
