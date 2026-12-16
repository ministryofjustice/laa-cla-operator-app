import {
  createCase,
  getAllCases,
  searchCases,
  loadCase,
  getThirdpartyDetails,
  saveClientNotes,
} from "./caseDetailsService.js";
import { loadCaseEventLogs, loadEventCodes } from "./eventCodesService.js";
import {
  savePersonalDetails,
  loadPersonalDetails,
} from "./personalDetailsService.js";
import {
  saveAdaptationDetails,
  loadAdaptationDetails,
} from "./adaptationDetailsService.js";
import { suspendCase } from "./suspensionService.js";
import { createDiagnosis, loadDiagnosis } from "./diagnosisService.js";

export * from "./baseApiService.js";
export * from "./caseDetailsService.js";
export * from "./personalDetailsService.js";
export * from "./eventCodesService.js";
export * from "./adaptationDetailsService.js";
export * from "./suspensionService.js";
export * from "./diagnosisService.js";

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
  loadEventCodes,
  suspendCase,
  loadCaseEventLogs,
  saveClientNotes,
  createDiagnosis,
  loadDiagnosis,

  /* c8 ignore next */
};
