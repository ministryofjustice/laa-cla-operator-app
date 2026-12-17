import {
  createCase,
  getAllCases,
  searchCases,
  loadCase,
  getThirdpartyDetails,
  loadCaseEventLogs,
  saveClientNotes,
  getFinancialEligibility,
  updateFinancialEligibility,
} from "./caseDetailsService.js";
import {
  savePersonalDetails,
  loadPersonalDetails,
} from "./personalDetailsService.js";
import {
  saveAdaptationDetails,
  loadAdaptationDetails,
} from "./adaptationDetailsService.js";
import { getBenefitTypeSuggestions } from "#src/services/cfeBenefitTypesClient.js";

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
  getFinancialEligibility,
  updateFinancialEligibility,
  getBenefitTypeSuggestions,

  /* c8 ignore next */
};
