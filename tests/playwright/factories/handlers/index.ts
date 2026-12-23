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
import type { Diagnosis } from "#types/api-types.js";

const initialDiagnosis: Diagnosis = {
  reference: "diagnosis-root",
  current_node_id: "",
  nodes: null,
  choices: [
    {
      id: "n2",
      label: "<p>Debt and housing - loss of home</p>",
      help_text:
        "<p>This category covers the legal area of Debt, and the areas of Housing covering home loss.</p><p>Debt covers advice on</p><ul><li>struggling to manage/pay debt</li><li>council tax, housing or mortgage arrears</li></ul>",
    },
    { id: "n73", label: "<p>Other housing matters</p>", help_text: null },
    {
      id: "n0",
      label:
        "<p>Education &amp; learning</p><script>window.graphScriptRan = true</script>",
      help_text:
        '<p>Education guidance from the graph.</p><script>window.graphScriptRan = true</script><img src="invalid" onerror="window.graphScriptRan = true"><a href="javascript:alert(1)">Unsafe link</a>',
    },
  ],
  state: "UNKNOWN",
  category: null,
  version_in_conflict: false,
};

const diagnoses = new Map<string, Diagnosis>([
  ["ED-0001-1102", initialDiagnosis],
  [
    "ED-0001-1103",
    {
      ...initialDiagnosis,
      reference: "diagnosis-in-progress",
      current_node_id: "n2",
      nodes: [
        {
          id: "n2",
          label: "<p>Debt and housing - loss of home</p>",
          heading: "Does the client need help?",
        },
      ],
      choices: [{ id: "next-question", label: "<p>Yes</p>" }],
    },
  ],
  [
    "ED-0001-1104",
    {
      ...initialDiagnosis,
      reference: "diagnosis-completed",
      current_node_id: "INSCOPE",
      nodes: [{ id: "INSCOPE", label: "In scope" }],
      choices: [],
      state: "INSCOPE",
      category: "debt",
    },
  ],
  [
    "ED-0001-1105",
    {
      ...initialDiagnosis,
      reference: "diagnosis-conflict",
      current_node_id: "old-node",
      choices: [],
      version_in_conflict: true,
    },
  ],
  [
    "ED-0001-1110",
    {
      ...initialDiagnosis,
      reference: "diagnosis-delete-failure",
      current_node_id: "INSCOPE",
      state: "INSCOPE",
      choices: [],
    },
  ],
  ["ED-0001-1108", { ...initialDiagnosis, choices: [] }],
]);

/**
 * Combined handlers array
 */
export const handlers = [
  http.get("*/call_centre/api/v1/category/debt/", () =>
    HttpResponse.json({ code: "debt", name: "Debt" }),
  ),
  http.patch("*/call_centre/api/v1/case/ED-0001-1109/", async ({ request }) =>
    JSON.stringify(await request.json()) ===
    JSON.stringify({ notes: "Scoping notes" })
      ? HttpResponse.json({ reference: "ED-0001-1109" })
      : new HttpResponse(null, { status: 400 }),
  ),
  http.get<{ caseId: string }>(
    "*/call_centre/api/v1/case/:caseId/diagnosis/",
    ({ params }) => {
      if (params.caseId === "ED-0001-1106") {
        return new HttpResponse(null, { status: 503 });
      }
      const diagnosis = diagnoses.get(params.caseId);
      return diagnosis
        ? HttpResponse.json(diagnosis)
        : new HttpResponse(null, { status: 404 });
    },
  ),
  http.post<{ caseId: string }>(
    "*/call_centre/api/v1/case/:caseId/diagnosis/move-down/",
    async ({ params, request }) => {
      const current = diagnoses.get(params.caseId);
      const body = (await request.json()) as { current_node_id?: string };
      const choice = current?.choices.find(
        (item) => item.id === body.current_node_id,
      );
      if (!current || !choice) {
        return new HttpResponse(null, { status: 400 });
      }
      const diagnosis: Diagnosis = current.nodes?.length
        ? {
            ...current,
            current_node_id: "INSCOPE",
            nodes: [...current.nodes, { label: "<p>In scope</p>" }],
            choices: [],
            state: "INSCOPE",
            category: "debt",
          }
        : {
            ...current,
            current_node_id: choice.id,
            nodes: [{ ...choice, heading: "Does the client need help?" }],
            choices: [{ id: "next-question", label: "<p>Yes</p>" }],
          };
      diagnoses.set(params.caseId, diagnosis);
      return HttpResponse.json(diagnosis);
    },
  ),
  http.post<{ caseId: string }>(
    "*/call_centre/api/v1/case/:caseId/diagnosis/move-up/",
    ({ params }) => {
      const current = diagnoses.get(params.caseId);
      if (!current?.nodes?.length) {
        return new HttpResponse(null, { status: 400 });
      }
      const diagnosis = { ...initialDiagnosis, reference: current.reference };
      diagnoses.set(params.caseId, diagnosis);
      return HttpResponse.json(diagnosis);
    },
  ),
  http.post<{ caseId: string }>(
    "*/call_centre/api/v1/case/:caseId/diagnosis/",
    async ({ params, request }) => {
      if (params.caseId === "ED-0001-1107") {
        return new HttpResponse(null, { status: 503 });
      }
      if (diagnoses.has(params.caseId)) {
        return new HttpResponse(null, { status: 405 });
      }
      if (JSON.stringify(await request.json()) !== "{}") {
        return new HttpResponse(null, { status: 400 });
      }
      const diagnosis = {
        ...initialDiagnosis,
        reference: `diagnosis-${params.caseId}`,
      };
      diagnoses.set(params.caseId, diagnosis);
      return HttpResponse.json(diagnosis, { status: 201 });
    },
  ),
  http.delete<{ caseId: string }>(
    "*/call_centre/api/v1/case/:caseId/diagnosis/",
    ({ params }) => {
      if (params.caseId === "ED-0001-1110") {
        return new HttpResponse(null, { status: 503 });
      }
      if (!diagnoses.delete(params.caseId)) {
        return new HttpResponse(null, { status: 404 });
      }
      return new HttpResponse(null, { status: 204 });
    },
  ),
  http.patch(
    "*/call_centre/api/v1/case/ED-0001-1104/eligibility_check/",
    async ({ request }) =>
      JSON.stringify(await request.json()) ===
      JSON.stringify({ has_passported_proceedings_letter: false })
        ? HttpResponse.json({ reference: "eligibility-1104" })
        : new HttpResponse(null, { status: 400 }),
  ),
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
      diagnosis: diagnoses.get("ED-0001-0010")?.reference ?? null,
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
        full_name: "Jane Doe",
        eligibility_check:
          params.caseId === "ED-0001-1104" ? "eligibility-1104" : null,
        diagnosis:
          params.caseId === "ED-0001-1106"
            ? "unavailable-diagnosis"
            : (diagnoses.get(params.caseId)?.reference ?? null),
      }),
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
  http.put(
    "*/call_centre/api/v1/case/:caseId/personal_details/",
    () => new HttpResponse(null, { status: 204 }),
  ),
  http.get("*/call_centre/api/v1/case/:caseId/logs/", () =>
    HttpResponse.json(eventLogs),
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
