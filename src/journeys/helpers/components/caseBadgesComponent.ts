import { MOJBadge } from "@ministryofjustice/hmpps-forge/moj-components";
import type { ChainableRef } from "@ministryofjustice/hmpps-forge/core/authoring";
import {
  Condition,
  Data,
  match,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";

type BadgeSource = "personalDetails" | "adaptationDetails" | "caseData";

interface BadgeDefinition {
  source: BadgeSource;
  field: string;
  operator: "equals" | "notEquals";
  condition: string | boolean | null;
  text: string;
  classes: string;
}

const badges: BadgeDefinition[] = [
  {
    source: "personalDetails",
    field: "safe_to_contact",
    operator: "equals",
    condition: "DONT_CALL",
    text: "Not safe to call",
    classes: "moj-badge--red",
  },
  {
    source: "adaptationDetails",
    field: "no_adaptations_required",
    operator: "equals",
    condition: false,
    text: "Support needs",
    classes: "moj-badge--blue",
  },
  {
    source: "adaptationDetails",
    field: "language",
    operator: "notEquals",
    condition: null,
    text: "Interpreter needed",
    classes: "moj-badge--purple",
  },
  {
    source: "adaptationDetails",
    field: "language",
    operator: "equals",
    condition: "WELSH",
    text: "Welsh language",
    classes: "moj-badge--bright-purple",
  },
  {
    source: "caseData",
    field: "thirdparty_details",
    operator: "notEquals",
    condition: null,
    text: "Third party",
    classes: "moj-badge--purple",
  },
];

/**
 * Builds homepage badges with visibility conditions from case data.
 * @param {ChainableRef} personalDetails - Reference to the client's personal details.
 * @param {ChainableRef} adaptationDetails - Reference to the client's adaptation details.
 * @param {ChainableRef} caseData - Reference to the case details.
 * @returns {Array<ReturnType<typeof MOJBadge>>} The conditional badge components.
 */
const displayBadges = (
  personalDetails: ChainableRef,
  adaptationDetails: ChainableRef,
  caseData: ChainableRef,
): Array<ReturnType<typeof MOJBadge>> => {
  const sources: Record<BadgeSource, ChainableRef> = {
    personalDetails,
    adaptationDetails,
    caseData,
  };

  return badges.map((b) => {
    const reference = sources[b.source].path(b.field);

    const condition = match(sources[b.source])
      .branch(
        Condition.IsRequired(),
        match(reference)
          .case(b.condition, b.operator === "equals")
          .otherwise(b.operator === "notEquals"),
      )
      .otherwise(false);

    return MOJBadge({
      text: b.text,
      classes: b.classes,
      visibleWhen: condition,
    });
  });
};

export const caseBadgesBlock = CollectionBlock({
  classes: "case-homepage-badges",
  collection: displayBadges(
    Data("personalDetails"),
    Data("adaptationDetails"),
    Data("case"),
  ),
  metadata: { region: "pageHeader" },
});
