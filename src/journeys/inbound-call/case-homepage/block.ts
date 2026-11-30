import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import { GovUKButton,GovUKSummaryList } from "@ministryofjustice/hmpps-forge/govuk-components";
import { MOJSubNavigation } from "@ministryofjustice/hmpps-forge/moj-components";
import {
  Format,
  Data,
} from "@ministryofjustice/hmpps-forge/core/authoring";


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

  GovUKSummaryList({
      card: {
        title: { text: 'Client’s communication and support needs ' },
        actions: {
          items: [
            { href: Format("/case/%1/adaptation-details", Data("case.reference")), text: 'Change', classes: 'govuk-link--destructive' },
          ],
        },
      },
      rows: [
        { key: { text: '' }, value: { text: ' Client suffers from anxiety. Please speak slowly and be prepared to repeat questions.' } },
      ],
    }),

    GovUKButton({ text: "Continue to Scope" }),
      ],
});
