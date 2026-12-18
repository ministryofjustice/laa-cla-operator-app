import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import { GovUKButton } from "@ministryofjustice/hmpps-forge/govuk-components";
import {
  notesBlock,
  caseSubNavigation,
} from "#src/journeys/helpers/components/index.js";

export const referCaseBlock = CollectionBlock({
  collection: [
    notesBlock,
    caseSubNavigation("refer"),
    GovUKButton({
      text: "Refer case",
    }),
  ],
});
