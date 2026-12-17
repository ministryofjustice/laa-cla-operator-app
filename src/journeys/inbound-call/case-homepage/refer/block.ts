import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import { caseSubNavigation } from "../../../helpers/components/navigationComponent.js";
import { GovUKButton } from "@ministryofjustice/hmpps-forge/govuk-components";

export const referCaseBlock = CollectionBlock({
  collection: [
    caseSubNavigation("refer"),
    GovUKButton({
      text: "Refer case",
    }),
  ],
});
