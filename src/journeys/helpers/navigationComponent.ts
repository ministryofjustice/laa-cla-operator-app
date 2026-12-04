import { MOJSubNavigation } from "@ministryofjustice/hmpps-forge/moj-components";
import { Data, Format } from "@ministryofjustice/hmpps-forge/core/authoring";

const caseSections = [
  { text: "Client's details", path: "client-details" },
  { text: "Scope", path: "scope" },
  { text: "Financial eligibility", path: "financial-eligibility" },
  { text: "Diversity", path: "diversity" },
  { text: "Referral", path: "refer" },
  { text: "Case history", path: "case-history" },
] as const;

type CaseSection = (typeof caseSections)[number]["path"];

/**
 * Returns the sub navigation component for case sections.
 * @param {CaseSection} activeSection - The currently active section.
 * @returns {ReturnType<typeof MOJSubNavigation>} The navigation component.
 */
export const caseSubNavigation = (
  activeSection: CaseSection,
): ReturnType<typeof MOJSubNavigation> =>
  MOJSubNavigation({
    label: "Case sections",
    items: caseSections.map(({ text, path }) => ({
      text,
      href:
        path === "financial-eligibility"
          ? Format(
              "/cases/%1/cfe-eligibility/change",
              Data("case.reference"),
            )
          : `./${path}`,
      active: path === activeSection,
    })),
  });
