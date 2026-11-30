import {
  createCase,
  getAllCases,
  savePersonalDetails,
  searchCases,
  loadCase,
  saveAdaptationDetails,
  loadPersonalDetails,
} from "./caseDetailsService.js";

export * from "./baseApiService.js";
export * from "./caseDetailsService.js";

export const apiService = {
  getAllCases,
  savePersonalDetails,
  searchCases,
  createCase,
  loadCase,
  saveAdaptationDetails,
  loadPersonalDetails,

  /* c8 ignore next */
};
