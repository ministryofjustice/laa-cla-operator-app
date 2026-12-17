import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import { caseSubNavigation } from "../../../helpers/navigationComponent.js";
import { GovUKLinkButton } from "@ministryofjustice/hmpps-forge/govuk-components";
import { notesBlock } from "#src/journeys/helpers/caseNotes.js";

export const diversityBlock = CollectionBlock({
  collection: [
    notesBlock,
    caseSubNavigation("diversity"),
    GovUKLinkButton({
      text: "Continue to referral",
      href: "./refer",
    }),
  ],
});
