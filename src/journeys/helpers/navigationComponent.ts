import { MOJSubNavigation } from "@ministryofjustice/hmpps-forge/moj-components";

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
 * @returns {JSX.Element} The navigation component.
 */
export const caseSubNavigation = (activeSection: CaseSection) =>
  MOJSubNavigation({
    label: "Case sections",
    items: caseSections.map(({ text, path }) => ({
      text,
      href: `./${path}`,
      active: path === activeSection,
    })),
  });
