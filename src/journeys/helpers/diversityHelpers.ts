import type { EffectFunctionContext } from "@ministryofjustice/hmpps-forge/core/authoring";
import {
  type DiversityData,
  DIVERSITY_NEXT_STEP,
} from "#types/effect-types.js";
import type { Session } from "express-session";
import type { CaseDetails } from "#types/api-types.js";

/**
 * Checks if a value is a valid diversity question key.
 * @param {unknown} value - The value to check if it is a valid diversity question key.
 * @returns {boolean} - True if the value is a valid diversity question key, false otherwise.
 */
export function isDiversityQuestion(
  value: unknown,
): value is keyof typeof DIVERSITY_NEXT_STEP {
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
  if (typeof question !== "string" || !isDiversityQuestion(question)) {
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

/**
 * Builds the diversity data object from the context and session data.
 * @param {EffectFunctionContext} context The context of the effect function.
 * @param {Session} session The current session object containing form data.
 * @param {CaseDetails} _case The case details associated with the diversity data.
 * @returns {DiversityData} The constructed diversity data object.
 */
export function buildDiversityData(
  context: EffectFunctionContext,
  session: Session,
  _case: CaseDetails,
): DiversityData {
  const sessionData = session.forms?.diversity?.[_case.reference] ?? {};
  //eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- We are asserting that the post data is of type DiversityData
  const data = {
    gender: context.getPostData("gender") ?? sessionData.gender,
    ethnicity: context.getPostData("ethnicity") ?? sessionData.ethnicity,
    disability: context.getPostData("disability") ?? sessionData.disability,
    question:
      context.getPostData("question") ?? sessionData.question ?? "gender",
  } as DiversityData;
  return data;
}
