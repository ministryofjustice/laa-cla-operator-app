import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import { caseSubNavigation } from "../../../helpers/components/navigationComponent.js";
import { GovUKLinkButton } from "@ministryofjustice/hmpps-forge/govuk-components";

export const scopePageBlock = CollectionBlock({
  collection: [
    caseSubNavigation("scope"),
    GovUKLinkButton({
      text: "Continue to financial eligibility",
      href: "./financial-eligibility",
    }),
  ],
});
