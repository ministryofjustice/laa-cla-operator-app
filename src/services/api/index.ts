import {
  createCase,
  getAllCases,
  searchCases,
  loadCase,
  saveAdaptationDetails,
  getThirdpartyDetails,
  getFinancialEligibility,
  updateFinancialEligibility,
} from "./caseDetailsService.js";
import {
  savePersonalDetails,
  loadPersonalDetails,
} from "./personalDetailsService.js";
import { getBenefitTypeSuggestions } from "#src/services/cfeBenefitTypesClient.js";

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
  getFinancialEligibility,
  updateFinancialEligibility,
  getBenefitTypeSuggestions,

  /* c8 ignore next */
};
