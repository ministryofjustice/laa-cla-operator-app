import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import { GovUKLinkButton } from "@ministryofjustice/hmpps-forge/govuk-components";
import {
  caseSubNavigation,
  notesBlock,
} from "#src/journeys/helpers/components/index.js";

export const scopePageBlock = CollectionBlock({
  collection: [
    notesBlock,
    caseSubNavigation("scope"),
    GovUKLinkButton({
      text: "Continue to financial eligibility",
      href: "./financial-eligibility",
    }),
  ],
});
