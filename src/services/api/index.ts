import {
  createCase,
  getAllCases,
  searchCases,
  loadCase,
  saveAdaptationDetails,
  getThirdpartyDetails,
  loadEventCodes,
  suspendCase,
  loadCaseEventLogs,
  saveClientNotes,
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
  loadEventCodes,
  suspendCase,
  loadCaseEventLogs,
  saveClientNotes,

  /* c8 ignore next */
};
