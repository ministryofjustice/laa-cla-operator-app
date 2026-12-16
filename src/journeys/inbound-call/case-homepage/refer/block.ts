import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import { caseSubNavigation } from "../../../helpers/navigationComponent.js";
import { GovUKButton } from "@ministryofjustice/hmpps-forge/govuk-components";
import {notesBlock} from "../../../helpers/caseNotes.js"

export const referCaseBlock = CollectionBlock({
  
  collection: [
    notesBlock,
    caseSubNavigation("refer"),
    GovUKButton({
      text: "Refer case",
    }),
  ],
});
