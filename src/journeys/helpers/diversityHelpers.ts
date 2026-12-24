import type { EffectFunctionContext } from "@ministryofjustice/hmpps-forge/core/authoring";
import {
  type DiversityData,
  DIVERSITY_NEXT_STEP,
} from "#types/effect-types.js";

/**
 * Checks if a value is a valid diversity question key.
 * @param {unknown} value - The value to check if it is a valid diversity question key.
 * @returns {boolean} - True if the value is a valid diversity question key, false otherwise.
 */
function isQuestion(value: unknown): value is keyof typeof DIVERSITY_NEXT_STEP {
  return typeof value === "string" && Object.hasOwn(DIVERSITY_NEXT_STEP, value);
}

/**
 * Handles skipping a diversity step and updates the diversity data accordingly.
 * @param {EffectFunctionContext} context - The context of the effect function.
 * @param {DiversityData} diversityData - The current diversity data being handled.
 * @returns {void} - No return value.
 */
export function handleSkipDiversityStep(
  context: EffectFunctionContext,
  diversityData: DiversityData,
): void {
  const question = context.getPostData("question");
  if (typeof question !== "string" || !isQuestion(question)) {
    //eslint-disable-next-line  @typescript-eslint/restrict-template-expressions -- We are intentionally throwing an error for invalid diversity skip step.
    throw new Error(`Invalid diversity skip step: ${question}`);
  }
  diversityData[question] = "Question skipped";
  //eslint-disable-next-line @typescript-eslint/prefer-destructuring -- We are intentionally not using destructuring to maintain clarity for the skipped question assignment.
  diversityData.question = DIVERSITY_NEXT_STEP[question];
}

/**
 * Handles updating the diversity data based on the current step.
 * @param {EffectFunctionContext} context - The context of the effect function.
 * @param {DiversityData} diversityData - The current diversity data being handled.
 * @returns {void} - No return value.
 */
export function handleDiversityStep(
  context: EffectFunctionContext,
  diversityData: DiversityData,
): void {
  if (context.getPostData("gender") !== undefined) {
    diversityData.question = "ethnicity";
  } else if (context.getPostData("ethnicity") !== undefined) {
    diversityData.question = "disability";
  } else if (context.getPostData("disability") !== undefined) {
    diversityData.question = "review";
  }
}
