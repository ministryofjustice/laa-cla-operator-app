import {
  createCase,
  getAllCases,
  searchCases,
  loadCase,
  getThirdpartyDetails,
  loadCaseEventLogs,
  saveClientNotes,
} from "./caseDetailsService.js";
import {
  savePersonalDetails,
  loadPersonalDetails,
} from "./personalDetailsService.js";
import {
  saveAdaptationDetails,
  loadAdaptationDetails,
} from "./adaptationDetailsService.js";

export * from "./baseApiService.js";
export * from "./caseDetailsService.js";
export * from "./personalDetailsService.js";
export * from "./adaptationDetailsService.js";

export const apiService = {
  getAllCases,
  savePersonalDetails,
  searchCases,
  createCase,
  loadCase,
  saveAdaptationDetails,
  loadAdaptationDetails,
  loadPersonalDetails,
  getThirdpartyDetails,
  loadCaseEventLogs,
  saveClientNotes,

  /* c8 ignore next */
};
