import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import { GovUKLinkButton } from "@ministryofjustice/hmpps-forge/govuk-components";
import { caseSubNavigation } from "#src/journeys/helpers/components/index.js";

export const caseHistoryBlock = CollectionBlock({
  collection: [
    caseSubNavigation("case-history"),
    GovUKLinkButton({
      text: "Back to case details",
      href: "./client-details",
    }),
  ],
});
