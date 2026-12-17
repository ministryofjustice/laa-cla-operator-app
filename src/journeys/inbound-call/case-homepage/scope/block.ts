import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import { caseSubNavigation } from "../../../helpers/navigationComponent.js";
import { GovUKLinkButton } from "@ministryofjustice/hmpps-forge/govuk-components";
import { notesBlock } from "#src/journeys/helpers/caseNotes.js";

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
