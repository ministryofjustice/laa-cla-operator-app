import { Format, Data, when, Condition } from "@ministryofjustice/hmpps-forge/core/authoring";
import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import { GovUKButton, GovUKSummaryList } from "@ministryofjustice/hmpps-forge/govuk-components";
import { MOJSubNavigation } from "@ministryofjustice/hmpps-forge/moj-components";
import { toRows } from "./helpers.js";

export const clientHomeBlock = CollectionBlock({
  collection: [
    MOJSubNavigation({
      label: "Case sections",
      // TODO: once sections are built add links to real pages
      items: [
        { text: "Client's details", href: "#details", active: true },
        { text: "Scope", href: "#scope" },
        { text: "Financial eligibility", href: "#eligibility" },
        { text: "Diversity", href: "#diversity" },
        { text: "Refer", href: "#refer" },
        { text: "Case history", href: "#history" },
      ],
    }),
    GovUKButton({ text: "Continue to Scope" }),
  ],
});

const adaptationDetailsLink = Format("/case/%1/adaptation-details", Data('case.reference'));
export const clientLanguageRequirementsBlock = CollectionBlock({
  collection: [
    GovUKSummaryList({
      card: {
        title: { text: "Client's language requirements" },
        actions: {    items: when(Data("adaptationDetails.language").match(Condition.IsRequired()))
      .then([{ href: adaptationDetailsLink, text: "Change" }])
      .else([]),},
      },
      rows: [
        ...toRows({
          label: "Language",
          value: Data("adaptationDetails.language"),
          enterLabel: "Enter Client's language requirements",
          link: adaptationDetailsLink,
          noChangeLink: true,
        }),
      ]
    })
  ]
})
