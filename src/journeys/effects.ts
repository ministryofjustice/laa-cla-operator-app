import type { Deps } from "#src/journeys/api.js";
import {
  type EffectFunctionExpr,
  type EffectFunctionContext,
  EffectRegistry,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import {
  FIRST_PAGE,
  getAuthenticatedAxios,
  getPageNumberFromQuery,
  getSearchParamFromAnswers,
  setPaginatedSearchData,
  SEARCH_PAGE_SIZE,
  hasDetails,
  getStringAnswer,
  getStringArrayAnswer,
  addAlert,
  getStringPostData,
  getSuggestedProvider,
} from "#src/journeys/helpers/effectHelpers.js";
import type { InboundCallContext } from "./types.js";
import type { Session, SessionData } from "express-session";
import type { Address } from "#src/services/postcodeLookup.js";
import { getCase } from "#src/journeys/helpers/caseHelpers.js";
import { CASE_HOMEPAGE_MAXIMUM_EVENT_LOGS, ZERO } from "#src/constants.js";
import { createCaseLoader } from "./helpers/caseLoader.factory.js";
import type {
  AssignProviderParams,
  EventCodesParams,
} from "#types/effect-types.js";

export interface InboundCallEffectShape {
  GetAllCases: () => EffectFunctionExpr;
  LoadCase: () => EffectFunctionExpr;
  LoadPersonalDetails: () => EffectFunctionExpr;
  LoadThirdPartyDetails: () => EffectFunctionExpr;
  LoadAdaptationDetails: () => EffectFunctionExpr;
  SetAgentName: () => EffectFunctionExpr;
  saveClientDetails: () => EffectFunctionExpr;
  saveClientAddress: () => EffectFunctionExpr;
  SearchCases: () => EffectFunctionExpr;
  SearchCasesPagination: () => EffectFunctionExpr;
  CreateCase: () => EffectFunctionExpr;
  AdaptationEffects: () => EffectFunctionExpr;
  PostcodeLookup: () => EffectFunctionExpr;
  SaveToSession: () => EffectFunctionExpr;
  SaveAddressLookup: () => EffectFunctionExpr;
  LoadEventCodes: (eventCodesParams: EventCodesParams) => EffectFunctionExpr;
  SuspendCase: () => EffectFunctionExpr;
  LoadCaseEventLogs: () => EffectFunctionExpr;
  SaveClientNotes: () => EffectFunctionExpr;
  LoadCaseContext: () => EffectFunctionExpr;
  LoadSuggestedProviders: () => EffectFunctionExpr;
  AssignProvider: () => EffectFunctionExpr;
}

export type InboundCallEffectsImplementation = (
  deps: Deps,
  eventKeyParams?: EventCodesParams,
) => (context: InboundCallContext) => Promise<void>;

export const InboundCallEffectsImplementation: Record<
  keyof InboundCallEffectShape,
  InboundCallEffectsImplementation
> = {
  /**
   * Implementation of the effect for retrieving all cases.
   * @param {Deps} deps - The dependencies required for the effect.
   * @returns {(context: EffectFunctionContext) => Promise<void>} Effect function bound to dependencies.
   */
  GetAllCases: (deps: Deps) => async (context: EffectFunctionContext) => {
    const authenticatedAxiosState = getAuthenticatedAxios(context);

    const result = await deps.caseApi.getAllCases(authenticatedAxiosState);
    context.setData("allCases", result);
  },

  LoadCase: createCaseLoader("case"),
  LoadPersonalDetails: createCaseLoader("personalDetails"),
  LoadThirdPartyDetails: createCaseLoader("thirdparty"),
  LoadAdaptationDetails: createCaseLoader("adaptationDetails"),

  /**
   * Update client adoption details
   * @param {Deps} deps - The dependencies required for the effect.
   * @returns {(context: EffectFunctionContext) => Promise<void>} Effect function bound to dependencies.
   */
  AdaptationEffects: (deps: Deps) => async (context: EffectFunctionContext) => {
    const _case = getCase(context);
    const authenticatedAxiosState = getAuthenticatedAxios(context);
    const isUpdate = hasDetails(_case.adaptation_details);

    const otherLanguage = getStringAnswer(
      context,
      "otherLanguageChoice",
    ).toUpperCase();

    const languageChoice = getStringArrayAnswer(context, "languageChoice");
    const comNeeds = getStringArrayAnswer(context, "communicationNeeds");

    const hasNothingToSave =
      languageChoice.length === ZERO &&
      otherLanguage === "" &&
      comNeeds.length === ZERO;

    if (hasNothingToSave) {
      context.setData("adaptationDetailsSaved", true);
      return;
    }

    const adoptionBody = {
      // Language choice
      language: languageChoice.includes("welsh") ? "WELSH" : otherLanguage,

      // Communication needs
      bsl_webcam: comNeeds.includes("bsl_webcam"),
      text_relay: comNeeds.includes("relayUK"),
      notes: context.getAnswer("otherSupportDetails"),
    };

    try {
      await deps.caseApi.saveAdaptationDetails(
        authenticatedAxiosState,
        isUpdate,
        _case.reference,
        adoptionBody,
      );
      context.setData("adaptationDetailsSaved", true);
    } catch {
      context.setData("adaptationDetailsSaved", false);
    }
  },

  /**
   * Store the signed-in agent name in step data for UI rendering.
   * @param {Deps} _deps - Unused dependencies parameter required by effect signature.
   * @returns {(context: InboundCallContext) => Promise<void>} Effect function bound to dependencies.
   */
  // eslint-disable-next-line @typescript-eslint/require-await -- Forge requires async functions even if not awaited
  SetAgentName: (_deps: Deps) => async (context: InboundCallContext) => {
    const session = context.getSession();
    if (session !== undefined) {
      context.setData("userName", session.user?.name ?? "[agent's name]");
    }
  },

  /**
   * Creates an effect that saves the client's address to the case.
   * @param {Deps} deps - The dependencies required for the effect.
   * @returns {(context: EffectFunctionContext) => Promise<void>} Effect function bound to dependencies.
   */
  saveClientAddress: (deps: Deps) => async (context: EffectFunctionContext) => {
    const _case = getCase(context);
    const authenticatedAxiosState = getAuthenticatedAxios(context);

    const address = {
      street: context.getAnswer("address-line-1"),
      postcode: context.getAnswer("postcode"),
    };

    try {
      await deps.caseApi.savePersonalDetails(
        authenticatedAxiosState,
        _case.reference,
        address,
        _case.personal_details,
      );
      context.setData("addressSaved", true);
    } catch {
      context.setData("addressSaved", false);
    }
  },

  /**
   * Save client details to the api.
   * @param {Deps} deps - The dependencies required for the effect.
   * @returns {(context: EffectFunctionContext) => Promise<void>} Effect function bound to dependencies.
   */
  saveClientDetails: (deps: Deps) => async (context: EffectFunctionContext) => {
    const _case = getCase(context);
    const authenticatedAxiosState = getAuthenticatedAxios(context);

    const apiPersonalDetails = {
      full_name: context.getPostData("fullName"),
      dob: context.getPostData("dateOfBirth"),
      mobile_phone: context.getPostData("phoneNumber"),
      safe_to_contact: context.getPostData("safeToCall"),
      email: context.getPostData("email"),
    };
    context.setData("personalDetails", apiPersonalDetails);

    await deps.caseApi.savePersonalDetails(
      authenticatedAxiosState,
      _case.reference,
      apiPersonalDetails,
      _case.personal_details,
    );
  },

  /**
   * Implementation of the effect for searching cases based on user input.
   * @param {Deps} deps - The dependencies required for the effect.
   * @returns {(context: EffectFunctionContext) => Promise<void>} Effect function bound to dependencies.
   */
  SearchCases: (deps: Deps) => async (context: EffectFunctionContext) => {
    const authenticatedAxiosState = getAuthenticatedAxios(context);
    const searchParam = getSearchParamFromAnswers(context).trim();

    if (searchParam.length === ZERO) return;
    context.setData("searchParam", searchParam);
    const result = await deps.caseApi.searchCases(authenticatedAxiosState, {
      query: searchParam,
      pageSize: SEARCH_PAGE_SIZE,
      pageNumber: FIRST_PAGE,
    });

    setPaginatedSearchData(context, result, FIRST_PAGE);
  },

  /**
   * Implementation of the effect for handling pagination of search results.
   * @param {Deps} deps - The dependencies required for the effect.
   * @returns {(context: EffectFunctionContext) => Promise<void>} Effect function bound to dependencies.
   */
  SearchCasesPagination:
    (deps: Deps) => async (context: EffectFunctionContext) => {
      const authenticatedAxiosState = getAuthenticatedAxios(context);
      const rawQ = context.getQueryParam("q");
      const queryFromUrl = Array.isArray(rawQ) ? rawQ[ZERO] : rawQ;
      const searchParam = (queryFromUrl ?? "").trim();

      if (searchParam.length === ZERO) return;

      context.setData("searchParam", searchParam);

      const result = await deps.caseApi.searchCases(authenticatedAxiosState, {
        query: searchParam,
        pageSize: SEARCH_PAGE_SIZE,
        pageNumber: getPageNumberFromQuery(context),
      });

      setPaginatedSearchData(context, result, getPageNumberFromQuery(context));
    },

  /**
   * Implementation of the effect for creating a new case based on user input.
   * @param {Deps} deps - The dependencies required for the effect.
   * @returns {(context: EffectFunctionContext) => Promise<void>} Effect function bound to dependencies.
   */
  CreateCase: (deps: Deps) => async (context: EffectFunctionContext) => {
    const authenticatedAxiosState = getAuthenticatedAxios(context);
    const { reference } = await deps.caseApi.createCase(
      authenticatedAxiosState,
    );
    context.setData("createdCaseRef", reference);
  },

  /**
   * Implementation of the effect for looking a postcode
   * @param {Deps} deps - The dependencies required for the effect.
   * @returns {(context: EffectFunctionContext) => Promise<void>} Effect function bound to dependencies.
   */
  PostcodeLookup: (deps: Deps) => async (context: EffectFunctionContext) => {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- Forge context returns a session compatible with express-session
    const session = context.getSession() as Session;
    const postcode = session.forms?.postcodeLookup?.postcode;
    const building = session.forms?.postcodeLookup?.building;
    const data = {
      building,
      postcode,
      //eslint-disable-next-line  @typescript-eslint/no-magic-numbers -- counter starts at zero
      count: 0,
      result: [] as Array<{ address: string; uprn: string }> | null,
      error: null as string | null,
    };
    // eslint-disable-next-line @typescript-eslint/strict-boolean-expressions -- this will capture all untruthy including null and undefined
    if (!postcode) {
      context.setData("lookup", data);
      return;
    }
    try {
      const addresses = await deps.postCodeApi.byPostcode(postcode, building);
      data.result = addresses.map((address: Address) => ({
        address: address.address,
        uprn: address.uprn,
      }));
      // eslint-disable-next-line @typescript-eslint/prefer-destructuring -- Direct property access is clearer here
      data.count = data.result.length;
      context.setData("lookup", data);
    } catch (error: unknown) {
      if (error instanceof Error) {
        // eslint-disable-next-line @typescript-eslint/prefer-destructuring -- Direct property access is clearer here
        data.error = error.message;
        context.setData("lookup", data);
      }
    }
  },

  /**
   * Implementation of the effect for saving form data to session
   * @param {Deps} deps - The dependencies required for the effect.
   * @returns {(context: EffectFunctionContext) => Promise<void>} Effect function bound to dependencies.
   */
  // eslint-disable-next-line @typescript-eslint/require-await -- Forge expects methods to be async
  SaveToSession: (deps: Deps) => async (context: EffectFunctionContext) => {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- Forge context returns a session compatible with express-session
    const session = context.getSession() as Session;
    session.forms ??= {};
    session.forms.postcodeLookup = {
      building: context.getPostData("building"),
      postcode: context.getPostData("postcode"),
    };
    session.save();
  },

  /**
   * Implementation of the effect for saving form data to the api
   * @param {Deps} deps - The dependencies required for the effect.
   * @returns {(context: EffectFunctionContext) => Promise<void>} Effect function bound to dependencies.
   */
  SaveAddressLookup: (deps: Deps) => async (context: EffectFunctionContext) => {
    const _case = getCase(context);
    const authenticatedAxiosState = getAuthenticatedAxios(context);
    const uprn = context.getPostData("address");
    const address = await deps.postCodeApi.byUPRN(String(uprn));
    await deps.caseApi.savePersonalDetails(
      authenticatedAxiosState,
      _case.reference,
      {
        postcode: address?.postcode,
        street: address?.address,
      },
      _case.personal_details,
    );
  },

  /**
   * Implementation of the effect for loading event codes based on the given parameters.
   * @param {Deps} deps - The dependencies required for the effect.
   * @returns {EffectFunctionContext} context - The effect function bound to dependencies.
   */
  LoadEventCodes:
    (deps: Deps) =>
    async (
      context: EffectFunctionContext,
      eventCodesParams?: EventCodesParams,
    ) => {
      // eslint-disable-next-line @typescript-eslint/strict-boolean-expressions -- Checking if eventCodesParams is not truthy
      if (!eventCodesParams) {
        throw new Error("Event key is required");
      }
      let eventCodes = await deps.caseApi.loadEventCodes(
        getAuthenticatedAxios(context),
        eventCodesParams.eventKey,
      );
      const { excludeEventCodes } = eventCodesParams;
      if (excludeEventCodes !== undefined) {
        eventCodes = eventCodes.filter(
          (event) => !excludeEventCodes.includes(event.code),
        );
      }
      context.setData("eventCodes", eventCodes);
    },
  /**
   * Implementation of the effect for suspending a case with the given event code and notes.
   * @param {Deps} deps - The dependencies required for the effect.
   * @returns {EffectFunctionContext} context - The effect function bound to dependencies.
   */
  SuspendCase: (deps: Deps) => async (context: EffectFunctionContext) => {
    const _case = getCase(context);
    const authenticatedAxiosState = getAuthenticatedAxios(context);
    const eventCode = context.getPostData<string>("code");
    const notes = context.getPostData<string>("notes") ?? "";
    // eslint-disable-next-line @typescript-eslint/strict-boolean-expressions -- Checking if eventCode is not truthy
    if (!eventCode) {
      throw new Error("Event code is required");
    }
    try {
      await deps.caseApi.suspendCase(
        authenticatedAxiosState,
        _case.reference,
        eventCode,
        notes,
      );
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      context.setData("suspendCaseErrorMessage", errorMessage);
      return;
    }

    //eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- getting session from context
    const session = context.getSession() as
      (Session & Partial<SessionData>) | undefined;

    //eslint-disable-next-line @typescript-eslint/strict-boolean-expressions -- Checking if session alerts is initialized
    if (!session?.alerts) {
      throw new Error("Session alerts are not initialized");
    }
    session.alerts.push({
      variant: "success",
      title: "",
      showTitleAsHeading: false,
      dismissible: true,
      text: "Case status updated",
    });
  },

  /**
   * Load case event logs into the current context.
   * @param {Deps} deps - The dependencies required for the effect.
   * @returns {(context: EffectFunctionContext) => Promise<void>} Effect function bound to dependencies.
   */
  LoadCaseEventLogs: (deps: Deps) => async (context: EffectFunctionContext) => {
    const _case = getCase(context);
    const authenticatedAxiosState = getAuthenticatedAxios(context);
    const eventLogs = await deps.caseApi.loadCaseEventLogs(
      authenticatedAxiosState,
      _case.reference,
    );
    context.setData("eventLogs", eventLogs);
    context.setData(
      "caseHomepageEventLogs",
      eventLogs.slice(ZERO, CASE_HOMEPAGE_MAXIMUM_EVENT_LOGS),
    );
  },

  /**
   * Implementation of the effect for saving form data to the api
   * @param {Deps} deps - The dependencies required for the effect.
   * @returns {(context: EffectFunctionContext) => Promise<void>} Effect function bound to dependencies.
   */
  SaveClientNotes: (deps: Deps) => async (context: EffectFunctionContext) => {
    const _case = getCase(context);
    const authenticatedAxiosState = getAuthenticatedAxios(context);

    const clientNote: unknown = context.getAnswer("clientNotes");

    if (typeof clientNote !== "string" || clientNote.trim() === "") {
      return;
    }
    await deps.caseApi.saveClientNotes(
      authenticatedAxiosState,
      _case.reference,
      { notes: clientNote },
    );
  },

  /**
   * Load case and related details
   * @param {Deps} deps - The dependencies required for the effect.
   * @returns {Promise<void>} Promise resolving when done.
   */
  LoadCaseContext: (deps: Deps) => async (context: InboundCallContext) => {
    await InboundCallEffectsImplementation.LoadCase(deps)(context);

    const _case = getCase(context);

    await Promise.all([
      hasDetails(_case.thirdparty_details)
        ? InboundCallEffectsImplementation.LoadThirdPartyDetails(deps)(context)
        : Promise.resolve(),

      hasDetails(_case.personal_details)
        ? InboundCallEffectsImplementation.LoadPersonalDetails(deps)(context)
        : Promise.resolve(),

      hasDetails(_case.adaptation_details)
        ? InboundCallEffectsImplementation.LoadAdaptationDetails(deps)(context)
        : Promise.resolve(),

      // Load case event logs
      InboundCallEffectsImplementation.LoadCaseEventLogs(deps)(context),
    ]);
  },
  /**
   * Load suggested providers for the case.
   * @param {Deps} deps - The dependencies required for the effect.
   * @returns {(context: EffectFunctionContext) => Promise<void>} Effect function bound to dependencies.
   */
  LoadSuggestedProviders:
    (deps: Deps) => async (context: EffectFunctionContext) => {
      const _case = getCase(context);
      const authenticatedAxiosState = getAuthenticatedAxios(context);

      const suggestedProviders = await deps.caseApi.suggestProviders(
        authenticatedAxiosState,
        _case.reference,
      );

      //eslint-disable-next-line @typescript-eslint/strict-boolean-expressions -- checking if _case.provider exists
      if (_case.provider) {
        const selectedProvider = suggestedProviders.suitable_providers.find(
          (provider) => provider.id === _case.provider,
        );
        context.setData("selectedProvider", selectedProvider);
      }

      context.setData("suggestedProviders", suggestedProviders);
      context.setData("referralProviders", [
        {
          ...suggestedProviders.suggested_provider,
          prefix: "Yes",
          suggested: true,
        },
        ...suggestedProviders.suitable_providers
          .filter(
            (provider) =>
              provider.id !== suggestedProviders.suggested_provider.id,
          )
          .map((provider) => ({
            ...provider,
            prefix: "No",
            suggested: false,
          })),
      ]);
    },
  /**
   * Assign a provider to the case.
   * @param {Deps} deps - The dependencies required for the effect.
   * @returns {(context: EffectFunctionContext) => Promise<void>} Effect function bound to dependencies.
   */
  AssignProvider: (deps: Deps) => async (context: EffectFunctionContext) => {
    const _case = getCase(context);
    const authenticatedAxiosState = getAuthenticatedAxios(context);

    const suggestedProvider = getSuggestedProvider(context);
    if (suggestedProvider === undefined) {
      throw new Error("Suggested provider is required");
    }

    const selectedProviderId =
      context.getPostData<string>("selectedProvider") ?? suggestedProvider.id;

    const data: AssignProviderParams = {
      providerId: selectedProviderId,
      isManual: String(suggestedProvider.id) !== selectedProviderId,
      notes: getStringPostData(context, `provider_note_${selectedProviderId}`),
      isSPOR: getStringPostData(context, "spor") === "SPOR",
    };

    await deps.caseApi.assignProvider(
      authenticatedAxiosState,
      _case.reference,
      data,
    );
    addAlert(context, {
      variant: "success",
      title: "",
      showTitleAsHeading: false,
      dismissible: true,
      text: "Case has been referred.",
    });
  },
};

export const InboundCallEffectsRegistry = new EffectRegistry<Deps>();

export const InboundCallEffects: InboundCallEffectShape = {
  GetAllCases: InboundCallEffectsRegistry.register(
    "GetAllCases",
    InboundCallEffectsImplementation.GetAllCases,
  ),
  LoadCase: InboundCallEffectsRegistry.register(
    "LoadCase",
    InboundCallEffectsImplementation.LoadCase,
  ),
  LoadPersonalDetails: InboundCallEffectsRegistry.register(
    "LoadPersonalDetails",
    InboundCallEffectsImplementation.LoadPersonalDetails,
  ),
  LoadThirdPartyDetails: InboundCallEffectsRegistry.register(
    "LoadThirdPartyDetails",
    InboundCallEffectsImplementation.LoadThirdPartyDetails,
  ),
  LoadAdaptationDetails: InboundCallEffectsRegistry.register(
    "LoadAdaptationDetails",
    InboundCallEffectsImplementation.LoadAdaptationDetails,
  ),
  AdaptationEffects: InboundCallEffectsRegistry.register(
    "AdaptationEffects",
    InboundCallEffectsImplementation.AdaptationEffects,
  ),
  SetAgentName: InboundCallEffectsRegistry.register(
    "SetAgentName",
    InboundCallEffectsImplementation.SetAgentName,
  ),
  saveClientAddress: InboundCallEffectsRegistry.register(
    "saveClientAddress",
    InboundCallEffectsImplementation.saveClientAddress,
  ),
  saveClientDetails: InboundCallEffectsRegistry.register(
    "saveClientDetails",
    InboundCallEffectsImplementation.saveClientDetails,
  ),
  SearchCases: InboundCallEffectsRegistry.register(
    "SearchCases",
    InboundCallEffectsImplementation.SearchCases,
  ),
  SearchCasesPagination: InboundCallEffectsRegistry.register(
    "SearchCasesPagination",
    InboundCallEffectsImplementation.SearchCasesPagination,
  ),
  CreateCase: InboundCallEffectsRegistry.register(
    "CreateCase",
    InboundCallEffectsImplementation.CreateCase,
  ),
  PostcodeLookup: InboundCallEffectsRegistry.register(
    "PostcodeLookup",
    InboundCallEffectsImplementation.PostcodeLookup,
  ),
  SaveToSession: InboundCallEffectsRegistry.register(
    "SaveToSession",
    InboundCallEffectsImplementation.SaveToSession,
  ),
  SaveAddressLookup: InboundCallEffectsRegistry.register(
    "SaveAddressLookup",
    InboundCallEffectsImplementation.SaveAddressLookup,
  ),
  LoadEventCodes: InboundCallEffectsRegistry.register(
    "LoadEventCodes",
    InboundCallEffectsImplementation.LoadEventCodes,
  ),
  SuspendCase: InboundCallEffectsRegistry.register(
    "SuspendCase",
    InboundCallEffectsImplementation.SuspendCase,
  ),
  LoadCaseEventLogs: InboundCallEffectsRegistry.register(
    "LoadCaseEventLogs",
    InboundCallEffectsImplementation.LoadCaseEventLogs,
  ),
  SaveClientNotes: InboundCallEffectsRegistry.register(
    "SaveClientNotes",
    InboundCallEffectsImplementation.SaveClientNotes,
  ),
  LoadCaseContext: InboundCallEffectsRegistry.register(
    "LoadCaseContext",
    InboundCallEffectsImplementation.LoadCaseContext,
  ),
  LoadSuggestedProviders: InboundCallEffectsRegistry.register(
    "LoadSuggestedProviders",
    InboundCallEffectsImplementation.LoadSuggestedProviders,
  ),
  AssignProvider: InboundCallEffectsRegistry.register(
    "AssignProvider",
    InboundCallEffectsImplementation.AssignProvider,
  ),
};
