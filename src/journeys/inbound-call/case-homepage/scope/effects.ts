import type { Deps } from "#src/journeys/api.js";
import { getCase } from "#src/journeys/helpers/caseHelpers.js";
import { getAuthenticatedAxios } from "#src/journeys/helpers/effectHelpers.js";
import type { EffectFunctionContext } from "@ministryofjustice/hmpps-forge/core/authoring";
import { ZERO } from "#src/constants.js";
import type { Diagnosis } from "#types/api-types.js";
import sanitizeHtml from "sanitize-html";

const LAST_NODE = -1;
const SCOPE_RESULTS: Record<string, string> = {
  INSCOPE: "In scope",
  OUTOFSCOPE: "Out of scope",
};

/**
 * Select the view matching the saved traversal.
 * @param {Diagnosis} diagnosis - The saved diagnosis.
 * @returns {string} Scope view.
 */
function scopeView(diagnosis: Diagnosis): string {
  if (diagnosis.version_in_conflict) return "version-conflict";
  if (diagnosis.state !== "UNKNOWN") return "completed";
  if (
    diagnosis.current_node_id !== "" ||
    (diagnosis.nodes?.length ?? ZERO) > ZERO
  ) {
    return "in-progress";
  }
  return "categories";
}

/**
 * Load the saved diagnosis or create an initial one.
 * @param {Deps} deps - Journey dependencies.
 * @returns {(context: EffectFunctionContext) => Promise<void>} Loading effect.
 */
export const loadScopeDiagnosis =
  (deps: Deps) => async (context: EffectFunctionContext) => {
    const caseDetails = getCase(context);
    const axios = getAuthenticatedAxios(context);
    const diagnosis =
      typeof caseDetails.diagnosis === "string" && caseDetails.diagnosis !== ""
        ? await deps.caseApi.loadDiagnosis(axios, caseDetails.reference)
        : await deps.caseApi.createDiagnosis(axios, caseDetails.reference);
    const nodes = diagnosis.nodes ?? [];

    context.setData("case", { ...caseDetails, diagnosis: diagnosis.reference });
    context.setData("scopeDiagnosis", diagnosis);
    context.setData("scopeView", scopeView(diagnosis));
    context.setData(
      "scopeResult",
      SCOPE_RESULTS[diagnosis.state] ?? diagnosis.state,
    );
    context.setData(
      "scopeCategoryName",
      diagnosis.category !== null && diagnosis.category !== ""
        ? await deps.caseApi.loadDiagnosisCategoryName(
            axios,
            diagnosis.category,
          )
        : "",
    );
    context.setData(
      "scopeNodes",
      nodes.map((node) => ({
        html: sanitizeHtml(node.description ?? node.label),
      })),
    );
    const heading = nodes.at(LAST_NODE)?.heading ?? "";
    context.setData(
      "scopeQuestion",
      sanitizeHtml(heading === "" ? "Select an answer" : heading, {
        allowedTags: [],
        allowedAttributes: {},
      }),
    );
    context.setData(
      "scopeChoices",
      diagnosis.choices.map((choice) => ({
        id: choice.id,
        labelHtml: sanitizeHtml(choice.label, {
          allowedTags: [],
          allowedAttributes: {},
        }),
        helpHtml: sanitizeHtml(choice.help_text ?? ""),
      })),
    );
  };

/**
 * Advance using a choice from the current diagnosis.
 * @param {Deps} deps - Journey dependencies.
 * @returns {(context: EffectFunctionContext) => Promise<void>} Advance effect.
 */
export const moveScopeDown =
  (deps: Deps) => async (context: EffectFunctionContext) => {
    const caseDetails = getCase(context);
    const axios = getAuthenticatedAxios(context);
    const choice =
      context.getPostData("scopeCategory") ??
      context.getPostData("scopeChoice");
    const diagnosis = await deps.caseApi.loadDiagnosis(
      axios,
      caseDetails.reference,
    );
    if (
      typeof choice !== "string" ||
      diagnosis.version_in_conflict ||
      diagnosis.state !== "UNKNOWN" ||
      !diagnosis.choices.some((item) => item.id === choice)
    ) {
      throw new Error("The selected scope answer is no longer available");
    }
    await deps.caseApi.moveDiagnosisDown(axios, caseDetails.reference, choice);
    context.clearAnswer("scopeChoice");
  };

/**
 * Return to the preceding diagnosis question.
 * @param {Deps} deps - Journey dependencies.
 * @returns {(context: EffectFunctionContext) => Promise<void>} Back effect.
 */
export const moveScopeUp =
  (deps: Deps) => async (context: EffectFunctionContext) => {
    const caseDetails = getCase(context);
    const axios = getAuthenticatedAxios(context);
    const diagnosis = await deps.caseApi.loadDiagnosis(
      axios,
      caseDetails.reference,
    );
    if (
      diagnosis.version_in_conflict ||
      diagnosis.state !== "UNKNOWN" ||
      (diagnosis.nodes?.length ?? ZERO) === ZERO
    ) {
      throw new Error("The scope diagnosis cannot be moved back");
    }
    await deps.caseApi.moveDiagnosisUp(axios, caseDetails.reference);
    context.clearAnswer("scopeChoice");
  };

/**
 * Delete a completed or version-conflicted diagnosis when restarting.
 * @param {Deps} deps - Journey dependencies.
 * @returns {(context: EffectFunctionContext) => Promise<void>} Deletion effect.
 */
export const deleteScopeDiagnosis =
  (deps: Deps) => async (context: EffectFunctionContext) => {
    const caseDetails = getCase(context);
    const axios = getAuthenticatedAxios(context);
    const diagnosis = await deps.caseApi.loadDiagnosis(
      axios,
      caseDetails.reference,
    );
    if (!diagnosis.version_in_conflict && diagnosis.state === "UNKNOWN") {
      throw new Error("An in-progress scope diagnosis cannot be deleted");
    }
    await deps.caseApi.deleteDiagnosis(axios, caseDetails.reference);
    if (
      typeof caseDetails.eligibility_check === "string" &&
      caseDetails.eligibility_check !== ""
    ) {
      await deps.caseApi.clearProceedingsLetter(axios, caseDetails.reference);
    }
  };
