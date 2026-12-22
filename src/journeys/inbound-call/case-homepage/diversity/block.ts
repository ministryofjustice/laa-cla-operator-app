import { CollectionBlock, HtmlBlock } from "@ministryofjustice/hmpps-forge/core/components";
import { GovUKRadioInput, GovUKButton, GovUKButtonGroup } from "@ministryofjustice/hmpps-forge/govuk-components";
import {
  notesBlock,
  caseSubNavigation,
} from "#src/journeys/helpers/components/index.js";
import { Condition, Self, validation , Data, and, not, Format, Session, or, Post, Answer } from "@ministryofjustice/hmpps-forge/core/authoring";

const hasDiversityData = Data("personalDetails.has_diversity")
  .match(Condition.Equals(true));

const buttons = [
  GovUKButton({
    text: "Continue",
    value: "continue",
  }),
  HtmlBlock({
    tag: "button",
    attributes: {
      type: "submit",
      name: "action",
      value: Format("skip %1", Data("diversity.question")),
      class: "govuk-link skip-question",
    },
    content: "Skip this question",
  }),
]; 

const genderBlock = CollectionBlock({
  visibleWhen: or(
    not(Post("question").match(Condition.IsRequired())), 
    and(
      Post("question").match(Condition.Equals("gender")),
      Data("diversity.question").match(Condition.Equals("gender"))
    )
  ),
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
      label: "Which of the following best describes your gender?",
      items: [
        { value: "male", text: "Male" },
        { value: "female", text: "Female" },
        {divider: "or"},
        { value: "prefer_not_to_say", text: "Prefer not to say" },
      ],
      dependentWhen: Post("question").match(Condition.Equals("gender")),
      validWhen: [
        validation({ condition: Self().match(Condition.IsRequired()), message: "Please select your gender" })
      ],
    }),
  ]
});


const ethnicityBlock = CollectionBlock({
  visibleWhen: and(not(hasDiversityData), Data("diversity.question").match(Condition.Equals("ethnicity"))),
  collection: [
    HtmlBlock({
      tag: "h2",
      classes: "govuk-heading-l",
      content: "What is your ethnicity?"
    }),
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
      label: "Which of the following best describes your ethnicity?",
      items: [
        { value: "Prefer not to say", text: "Prefer not to say" },
        { value: "Client Not Asked", text: "Client Not Asked" },
        { value: "White British", text: "White: British" },
        { value: "White Irish", text: "White: Irish" },
        { value: "Black or Black British Caribbean", text: "Black or Black British: Caribbean" },
        { value: "Black or Black British African", text: "Black or Black British: African" },
        { value: "Black or Black British Other", text: "Black or Black British: Other" },
        { value: "Asian or Asian British Indian", text: "Asian or Asian British: Indian" },
        { value: "Asian or Asian British Pakistani", text: "Asian or Asian British: Pakistani" },
        { value: "Asian or Asian British Bangladeshi", text: "Asian or Asian British: Bangladeshi" },
        { value: "Asian or Asian British Other", text: "Asian or Asian British: Other" },
        { value: "Chinese", text: "Chinese" },
        { value: "Mixed White and Black Caribbean", text: "Mixed: White and Black Caribbean" },
        { value: "Mixed White and Black African", text: "Mixed: White and Black African" },
        { value: "Mixed White and Asian", text: "Mixed: White and Asian" },
        { value: "Mixed Other", text: "Mixed: Other" },
        { value: "Gypsy/Traveller", text: "Gypsy/Traveller" },
        { value: "Other", text: "Other" },
      ],
      dependentWhen: Data("diversity.question").match(Condition.Equals("ethnicity")),
      validWhen: [
        validation({ 
          condition: Self().match(Condition.IsRequired()),
          message: "Please select your ethnicity"
        })
      ],
    }),
  ]
});

export const diversityBlock = CollectionBlock({
  collection: [
    notesBlock,
    caseSubNavigation("diversity"),
    genderBlock,
    ethnicityBlock,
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
          text: "Continue",
          value: "continue",
        }),
      HtmlBlock({
        tag: "button",
        attributes: {
          type: "submit",
          name: "action",
          value: Format("skip %1", Data("diversity.question")),
          class: "govuk-link skip-question",
        },
        content: "Skip this question",
      }),
      ]
    })
  ],
});
