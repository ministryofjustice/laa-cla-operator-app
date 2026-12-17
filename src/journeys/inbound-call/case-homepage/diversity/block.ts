import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import { caseSubNavigation } from "../../../helpers/components/navigationComponent.js";
import { GovUKLinkButton } from "@ministryofjustice/hmpps-forge/govuk-components";

export const diversityBlock = CollectionBlock({
  collection: [
    caseSubNavigation("diversity"),
    GovUKLinkButton({
      text: "Continue to referral",
      href: "./refer",
    }),
  ],
});
