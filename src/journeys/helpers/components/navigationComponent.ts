import { MOJSubNavigation } from "@ministryofjustice/hmpps-forge/moj-components";
import {
  Format,
  type ChainableRef,
} from "@ministryofjustice/hmpps-forge/core/authoring";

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
 * @param {ChainableRef} [caseId] - Case identifier for absolute case-section URLs.
 * @returns {ReturnType<typeof MOJSubNavigation>} The navigation component.
 */
export const caseSubNavigation = (
  activeSection: CaseSection,
  caseId?: ChainableRef,
): ReturnType<typeof MOJSubNavigation> =>
  MOJSubNavigation({
    label: "Case sections",
    metadata: { region: "caseNavigation" },
    items: caseSections.map(({ text, path }) => ({
      text,
      href:
        caseId !== undefined
          ? Format("/case/%1/%2", caseId, path)
          : `./${path}`,
      active: path === activeSection,
    })),
  });
