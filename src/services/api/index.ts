import {
  createCase,
  getAllCases,
  updatePersonalDetails,
  searchCases,
  loadCase,
  saveAdaptationDetails,
  getThirdpartyDetails,
} from "./caseDetailsService.js";
import { getGuidanceNoteByName } from "./guidanceNotesApiService.js";

export * from "./baseApiService.js";
export * from "./caseDetailsService.js";

export const apiService = {
  getAllCases,
  updatePersonalDetails,
  searchCases,
  createCase,
  loadCase,
  saveAdaptationDetails,
  getThirdpartyDetails,
  /* c8 ignore next */
};

export const guidanceNotesApi = {
  getGuidanceNoteByName,
  /* c8 ignore next */
};
