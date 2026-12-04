import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import type {
  GetAllCasesResponse,
  SearchCasesParams,
  CaseDetails,
  SearchCasesResponse,
  saveAdaptationDetailsParams,
  ThirdPartyDetails,
  GuidanceNoteResponse,
} from "#types/api-types.js";
import type { PostcodeLookupService } from "#src/services/postcodeLookup.js";

export interface Deps {
  caseApi: CaseApiService;
  postCodeApi: PostcodeLookupService;
  guidanceNotesApi: GuidanceNotesApiService;
}

export interface CaseApiService {
  getAllCases: (
    axiosMiddleware: AxiosInstanceWrapper,
  ) => Promise<GetAllCasesResponse>;
  loadCase: (
    axiosMiddleware: AxiosInstanceWrapper,
    caseId: string,
  ) => Promise<CaseDetails>;
  getThirdpartyDetails: (
    axiosMiddleware: AxiosInstanceWrapper,
    caseId: string,
  ) => Promise<ThirdPartyDetails>;
  searchCases: (
    axiosMiddleware: AxiosInstanceWrapper,
    params: SearchCasesParams,
  ) => Promise<SearchCasesResponse>;
  createCase: (axiosMiddleware: AxiosInstanceWrapper) => Promise<CaseDetails>;
  updatePersonalDetails: (
    axiosMiddleware: AxiosInstanceWrapper,
    caseId: string,
    body: Record<string, unknown>,
  ) => Promise<void>;
  saveAdaptationDetails: (
    axiosMiddleware: AxiosInstanceWrapper,
    isCreate: boolean,
    caseId: string,
    body: Record<string, unknown>,
  ) => Promise<saveAdaptationDetailsParams>;
}

export interface GuidanceNotesApiService {
  getGuidanceNoteByName: (
    axiosMiddleware: AxiosInstanceWrapper,
    name: string,
  ) => Promise<GuidanceNoteResponse>;
}
