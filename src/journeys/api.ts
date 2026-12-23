import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import type {
  GetAllCasesResponse,
  SearchCasesParams,
  CaseDetails,
  SearchCasesResponse,
  ThirdPartyDetails,
  EventCodesResponse,
  CaseLogResponse,
  SaveClientNotesParams,
  AdaptationDetailsResponse,
  PersonalDetails,
  Diagnosis,
} from "#types/api-types.js";
import type { PostcodeLookupService } from "#src/services/postcodeLookup.js";

export interface Deps {
  caseApi: CaseApiService;
  postCodeApi: PostcodeLookupService;
}

export interface CaseApiService {
  loadDiagnosis: (
    axiosMiddleware: AxiosInstanceWrapper,
    caseId: string,
  ) => Promise<Diagnosis>;
  loadDiagnosisCategoryName: (
    axiosMiddleware: AxiosInstanceWrapper,
    code: string,
  ) => Promise<string>;
  createDiagnosis: (
    axiosMiddleware: AxiosInstanceWrapper,
    caseId: string,
  ) => Promise<Diagnosis>;
  deleteDiagnosis: (
    axiosMiddleware: AxiosInstanceWrapper,
    caseId: string,
  ) => Promise<void>;
  moveDiagnosisDown: (
    axiosMiddleware: AxiosInstanceWrapper,
    caseId: string,
    choice: string,
  ) => Promise<Diagnosis>;
  moveDiagnosisUp: (
    axiosMiddleware: AxiosInstanceWrapper,
    caseId: string,
  ) => Promise<Diagnosis>;
  clearProceedingsLetter: (
    axiosMiddleware: AxiosInstanceWrapper,
    caseId: string,
  ) => Promise<void>;
  getAllCases: (
    axiosMiddleware: AxiosInstanceWrapper,
  ) => Promise<GetAllCasesResponse>;
  loadCase: (
    axiosMiddleware: AxiosInstanceWrapper,
    caseId: string,
  ) => Promise<CaseDetails>;
  loadPersonalDetails: (
    axiosMiddleware: AxiosInstanceWrapper,
    caseId: string,
  ) => Promise<PersonalDetails>;
  getThirdpartyDetails: (
    axiosMiddleware: AxiosInstanceWrapper,
    caseId: string,
  ) => Promise<ThirdPartyDetails>;
  searchCases: (
    axiosMiddleware: AxiosInstanceWrapper,
    params: SearchCasesParams,
  ) => Promise<SearchCasesResponse>;
  createCase: (axiosMiddleware: AxiosInstanceWrapper) => Promise<CaseDetails>;
  savePersonalDetails: (
    axiosMiddleware: AxiosInstanceWrapper,
    caseId: string,
    body: Record<string, unknown>,
    personalDetailsReference?: string,
  ) => Promise<void>;
  saveAdaptationDetails: (
    axiosMiddleware: AxiosInstanceWrapper,
    isCreate: boolean,
    caseId: string,
    body: Record<string, unknown>,
  ) => Promise<AdaptationDetailsResponse>;
  loadCaseEventLogs: (
    axiosMiddleware: AxiosInstanceWrapper,
    caseId: string,
  ) => Promise<CaseLogResponse[]>;
  saveClientNotes: (
    axiosMiddleware: AxiosInstanceWrapper,
    caseId: string,
    body: SaveClientNotesParams,
  ) => Promise<CaseDetails>;
  loadAdaptationDetails: (
    axiosMiddleware: AxiosInstanceWrapper,
    caseId: string,
  ) => Promise<AdaptationDetailsResponse>;
  loadEventCodes: (
    axiosMiddleware: AxiosInstanceWrapper,
    eventKey: string,
  ) => Promise<EventCodesResponse[]>;
  suspendCase: (
    axiosMiddleware: AxiosInstanceWrapper,
    caseId: string,
    eventCode: string,
    notes: string,
  ) => Promise<void>;
}
