import {
  createCase,
  getAllCases,
  searchCases,
  loadCase,
  saveAdaptationDetails,
  getThirdpartyDetails,
} from "./caseDetailsService.js";
import { getGuidanceNoteByName } from "./guidanceNotesApiService.js";
import {
  savePersonalDetails,
  loadPersonalDetails,
} from "./personalDetailsService.js";
import { getGuidanceNoteByName } from "./guidanceNotesApiService.js";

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
  /* c8 ignore next */
};

export const guidanceNotesApi = {
  getGuidanceNoteByName,
  /* c8 ignore next */
};

export const guidanceNotesApi = {
  getGuidanceNoteByName,
  /* c8 ignore next */
};