import { type EffectFunctionContext } from "@ministryofjustice/hmpps-forge/core/authoring";
import type { CaseDetails } from "#types/api-types.js";

/**
 * Get the current case
 * @param {EffectFunctionContext} context - The forge context
 * @returns {CaseDetails} - Returns the current case
 */
export function getCase(context: EffectFunctionContext): CaseDetails {
  return context.getData<CaseDetails>("case");
}
