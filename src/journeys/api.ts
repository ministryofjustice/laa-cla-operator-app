import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import type {
  GetAllCasesResponse,
  SearchCasesParams,
  CaseDetails,
  SearchCasesResponse,
  saveAdaptationDetailsParams,
  ThirdPartyDetails,
  EventCodesResponse,
  CaseLogResponse,
  SaveClientNotesParams,
} from "#types/api-types.js";
import type { PostcodeLookupService } from "#src/services/postcodeLookup.js";

export interface Deps {
  caseApi: CaseApiService;
  postCodeApi: PostcodeLookupService;
}

export interface CaseApiService {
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
  ) => Promise<Record<string, unknown>>;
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
  ) => Promise<saveAdaptationDetailsParams>;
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
  loadCaseEventLogs: (
    axiosMiddleware: AxiosInstanceWrapper,
    caseId: string,
  ) => Promise<CaseLogResponse[]>;
  saveClientNotes: (
    axiosMiddleware: AxiosInstanceWrapper,
    caseId: string,
    body: SaveClientNotesParams,
  ) => Promise<CaseDetails>;
}
