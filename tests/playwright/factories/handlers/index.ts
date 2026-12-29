/**
 * MSW Handlers Index
 *
 * Composes all domain-specific handlers into a single array for MSW server.
 * Following MSW best practices for modular handler organization.
 *
 * @see https://mswjs.io/docs/best-practices/structuring-handlers
 */

import { http, HttpResponse } from "msw";
import { eventLogs } from "./data/eventLogs.js";
import { cfeMockResponseHandlers } from "./cfeMockResponses.js";

type EligibilityCheck = Record<string, unknown>;

// In-memory eligibility checks keyed by case reference. Like cla_backend, a case has no
// eligibility check (404) until one is created with POST; PATCH then updates it.
const eligibilityChecks = new Map<string, EligibilityCheck>();
const personalDetails = new Map<string, Record<string, unknown>>();

/**
 * Combined handlers array
 */
export const handlers = [
  ...cfeMockResponseHandlers,
  http.get("*/call_centre/api/v1/case/", () =>
    HttpResponse.json({
      count: 0,
      next: null,
      previous: null,
      results: [],
    }),
  ),
  http.get("*/call_centre/api/v1/case/ED-0001-0010", () =>
    HttpResponse.json({
      reference: "ED-0001-0010",
      full_name: "<em>Jane & Doe</em>",
      personal_details: "PDR-001",
      adaptation_details: "ADR-001",
      thirdparty_details: null,
    }),
  ),
  http.get("*/call_centre/api/v1/case/ED-0001-0010/adaptation_details/", () =>
    HttpResponse.json({
      reference: "ADR-001",
      no_adaptations_required: false,
      language: "WELSH",
      bsl_webcam: false,
      minicom: false,
      text_relay: false,
      skype_webcam: false,
      notes: "",
      callback_preference: false,
    }),
  ),
  http.get<{ caseId: string }>(
    "*/call_centre/api/v1/case/:caseId",
    ({ params }) =>
      HttpResponse.json({
        reference: params.caseId,
        personal_details: "PDR-001",
        date_of_birth:
          params.caseId === "EL-NO-DOB"
            ? null
            : params.caseId === "CFE-MOCK-INELIGIBLE"
              ? `${new Date().getFullYear() - 11}-03-27`
              : (personalDetails.get(params.caseId)?.dob ?? "1980-05-14"),
      }),
  ),
  http.patch<{ caseId: string }, { notes: string }>(
    "*/call_centre/api/v1/case/:caseId/",
    async ({ params, request }) => {
      const { notes } = await request.json();
      if (params.caseId === "EL-NOTEPAD" && notes !== "Notes for this case") {
        return HttpResponse.json(
          { detail: "Unexpected notes" },
          { status: 400 },
        );
      }
      return HttpResponse.json({ reference: params.caseId, notes });
    },
  ),
  // No personal details available for this specific case, returns empty object
  http.get(
    "*/call_centre/api/v1/case/ED-0001-0002/personal_details/",
    ({ params }) => HttpResponse.json({}),
  ),
  http.get(
    "*/call_centre/api/v1/case/:caseId/personal_details/",
    ({ params }) =>
      HttpResponse.json({
        full_name: "Jane Doe",
        dob: { month: "10", day: "10", year: "1988" },
        email: "jane.doe@example.com",
        mobile_phone: "1234567890",
        safe_to_contact: "SAFE",
        announce_call: true,
        street: "102 Petty France",
        postcode: "SW1H 9AJ",
      }),
  ),
  http.patch<{ caseId: string }, Record<string, unknown>>(
    "*/call_centre/api/v1/case/:caseId/personal_details/",
    async ({ params, request }) => {
      if (params.caseId === "EL-SAVE-FAIL") {
        return HttpResponse.json(
          { detail: "Unable to save personal details." },
          { status: 500 },
        );
      }
      const details = await request.json();
      const dob = details.dob;
      if (
        dob !== undefined &&
        (typeof dob !== "object" ||
          dob === null ||
          !("day" in dob) ||
          !("month" in dob) ||
          !("year" in dob) ||
          !/^\d{1,2}$/u.test(String(dob.day)) ||
          !/^\d{1,2}$/u.test(String(dob.month)) ||
          !/^\d{4}$/u.test(String(dob.year)))
      ) {
        return HttpResponse.json(
          {
            dob: [
              'Date field has wrong format. Use { "day": 25, "month": 12, "year": 2012 }',
            ],
          },
          { status: 400 },
        );
      }
      personalDetails.set(params.caseId, {
        ...personalDetails.get(params.caseId),
        ...details,
        ...(typeof dob === "object" &&
        dob !== null &&
        "day" in dob &&
        "month" in dob &&
        "year" in dob
          ? {
              dob: `${String(dob.year)}-${String(dob.month).padStart(2, "0")}-${String(dob.day).padStart(2, "0")}`,
            }
          : {}),
      });
      return new HttpResponse(null, { status: 204 });
    },
  ),
  http.get("*/call_centre/api/v1/case/:caseId/logs/", () =>
    HttpResponse.json(eventLogs),
  ),
  http.get<{ caseId: string }>(
    "*/call_centre/api/v1/case/:caseId/eligibility_check/",
    ({ params }) => {
      const check = eligibilityChecks.get(params.caseId);
      return check === undefined
        ? HttpResponse.json({ detail: "Not found." }, { status: 404 })
        : HttpResponse.json(check);
    },
  ),
  http.post<{ caseId: string }, EligibilityCheck>(
    "*/call_centre/api/v1/case/:caseId/eligibility_check/",
    async ({ params, request }) => {
      const check = { reference: params.caseId, ...(await request.json()) };
      eligibilityChecks.set(params.caseId, check);
      return HttpResponse.json(check, { status: 201 });
    },
  ),
  http.patch<{ caseId: string }, EligibilityCheck>(
    "*/call_centre/api/v1/case/:caseId/eligibility_check/",
    async ({ params, request }) => {
      const existing = eligibilityChecks.get(params.caseId);
      if (existing === undefined) {
        return HttpResponse.json({ detail: "Not found." }, { status: 404 });
      }
      const check = { ...existing, ...(await request.json()) };
      eligibilityChecks.set(params.caseId, check);
      return HttpResponse.json(check);
    },
  ),
  // Health check endpoint for testing
  http.get("/health", () =>
    HttpResponse.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      msw: "active",
    }),
  ),
];
