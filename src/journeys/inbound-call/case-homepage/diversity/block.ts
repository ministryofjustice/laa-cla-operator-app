import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import { GovUKLinkButton } from "@ministryofjustice/hmpps-forge/govuk-components";
import {
  notesBlock,
  caseSubNavigation,
} from "#src/journeys/helpers/components/index.js";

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
