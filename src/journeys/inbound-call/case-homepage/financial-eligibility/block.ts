import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import { GovUKLinkButton } from "@ministryofjustice/hmpps-forge/govuk-components";
import {
  notesBlock,
  caseSubNavigation,
} from "#src/journeys/helpers/components/index.js";

export const financialEligibilityBlock = CollectionBlock({
  collection: [
    notesBlock,
    caseSubNavigation("financial-eligibility"),
    GovUKLinkButton({
      text: "Continue to diversity",
      href: "./diversity",
    }),
  ],
});
