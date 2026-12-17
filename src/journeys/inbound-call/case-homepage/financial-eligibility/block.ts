import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import { caseSubNavigation } from "../../../helpers/components/navigationComponent.js";
import { GovUKLinkButton } from "@ministryofjustice/hmpps-forge/govuk-components";

export const financialEligibilityBlock = CollectionBlock({
  collection: [
    caseSubNavigation("financial-eligibility"),
    GovUKLinkButton({
      text: "Continue to diversity",
      href: "./diversity",
    }),
  ],
});
