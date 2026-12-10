import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import { Data, Format } from "@ministryofjustice/hmpps-forge/core/authoring";
import { caseSubNavigation } from "../../../helpers/navigationComponent.js";
import { GovUKLinkButton } from "@ministryofjustice/hmpps-forge/govuk-components";

export const financialEligibilityBlock = CollectionBlock({
  collection: [
    caseSubNavigation("financial-eligibility"),
    GovUKLinkButton({
      text: "Enter financial eligibility",
      href: Format("/cases/%1/cfe-eligibility/change", Data("case.reference")),
    }),
    GovUKLinkButton({
      text: "Continue to diversity",
      href: "./diversity",
    }),
  ],
});
