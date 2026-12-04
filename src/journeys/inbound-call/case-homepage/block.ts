import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import { GovUKButton } from "@ministryofjustice/hmpps-forge/govuk-components";
import { MOJSubNavigation } from "@ministryofjustice/hmpps-forge/moj-components";
import { Data, Format } from "@ministryofjustice/hmpps-forge/core/authoring";
import { thirdPartySummaryBlock } from "./blocks/thirdpartyBlock.js";
import { clientPersonalDetailsBlock } from "./blocks/client-details-block.js";

export const caseHomepageBlock = CollectionBlock({
  collection: [
    MOJSubNavigation({
      label: "Case sections",
      // TODO: once sections are built add links to real pages
      items: [
        { text: "Client's details", href: "#details", active: true },
        { text: "Scope", href: "#scope" },
        {
          text: "Financial eligibility",
          href: Format(
            "/cases/%1/cfe-eligibility/change",
            Data("case.reference"),
          ),
        },
        { text: "Diversity", href: "#diversity" },
        { text: "Refer", href: "#refer" },
        { text: "Case history", href: "#history" },
      ],
    }),
    clientPersonalDetailsBlock,
    ...thirdPartySummaryBlock,
    GovUKButton({ text: "Continue to scope" }),
  ],
});
