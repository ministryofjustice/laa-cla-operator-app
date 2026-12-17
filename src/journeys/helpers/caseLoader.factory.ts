import type { InboundCallEffectsImplementation } from "#src/journeys/effects.js";
import { getAuthenticatedAxios } from "#src/journeys/helpers/effectHelpers.js";
import { getCase } from "#src/journeys/helpers/caseHelpers.js";

const caseLoaders = {
  case: {
    method: "loadCase",
    idSource: "request",
  },
  personalDetails: {
    method: "loadPersonalDetails",
    idSource: "request",
  },
  thirdparty: {
    method: "getThirdpartyDetails",
    idSource: "case",
  },
  adaptationDetails: {
    method: "loadAdaptationDetails",
    idSource: "case",
  },
} as const;

type CaseDataKey = keyof typeof caseLoaders;

/**
 * Creates an effect that retrieves case-related data
 * from the API and stores it in the Forge context.
 *
 * @param {CaseDataKey} dataKey - The context data key.
 * @returns {InboundCallEffectsImplementation} The load effect.
 */
export function createCaseLoader(
  dataKey: CaseDataKey,
): InboundCallEffectsImplementation {
  return (deps) => async (context) => {
    const {
      [dataKey]: { method, idSource },
    } = caseLoaders;

    const caseId =
      idSource === "request"
        ? context.getRequestParam("caseId")
        : getCase(context).reference;

    if (caseId === undefined) {
      throw new Error("Case id is required to load case details");
    }

    const authenticatedAxiosState = getAuthenticatedAxios(context);

    const result = await deps.caseApi[method](authenticatedAxiosState, caseId);

    context.setData(dataKey, result);
  };
}
