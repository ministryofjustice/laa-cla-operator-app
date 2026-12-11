import {
  createCase,
  getAllCases,
  searchCases,
  loadCase,
  saveAdaptationDetails,
  getThirdpartyDetails,
  loadCaseEventLogs,
} from "./caseDetailsService.js";
import {
  savePersonalDetails,
  loadPersonalDetails,
} from "./personalDetailsService.js";

export * from "./baseApiService.js";
export * from "./caseDetailsService.js";
export * from "./personalDetailsService.js";

export const apiService = {
  getAllCases,
  savePersonalDetails,
  searchCases,
  createCase,
  loadCase,
  saveAdaptationDetails,
  loadPersonalDetails,
  getThirdpartyDetails,
  loadCaseEventLogs,

  /* c8 ignore next */
};
