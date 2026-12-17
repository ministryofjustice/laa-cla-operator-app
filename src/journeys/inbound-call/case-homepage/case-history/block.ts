import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import { caseSubNavigation } from "../../../helpers/components/navigationComponent.js";
import { GovUKLinkButton } from "@ministryofjustice/hmpps-forge/govuk-components";

export const caseHistoryBlock = CollectionBlock({
  collection: [
    caseSubNavigation("case-history"),
    GovUKLinkButton({
      text: "Back to case details",
      href: "./client-details",
    }),
  ],
});
