import {
  journey,
  access,
  Data,
  Condition,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import { scopeStep } from "./case-homepage/scope/step.js";
import { dashboardStep } from "./dashboard/step.js";
import { searchClientStep } from "./search-client/step.js";
import { addClientDetailsStep } from "./add-client-details/step.js";
import { InboundCallEffects } from "../effects.js";
import { addAddressStep } from "./add-address/step.js";
import { adaptationDetails } from "./adaptation_details/step.js";
import {
  addressLookupStep1,
  addressLookupStep2,
} from "./address-lookup/step.js";
import { referCaseStep } from "./case-homepage/refer/step.js";

import { clientDetailsStep } from "./case-homepage/client-details/step.js";
import { financialEligibilityStep } from "./case-homepage/financial-eligibility/step.js";
import { diversityStep } from "./case-homepage/diversity/step.js";
import { caseHistoryStep } from "./case-homepage/case-history/step.js";

// Define the journeys
export const dashboardJourney = journey({
  code: "dashboard",
  title: "Dashboard",
  path: "/dashboard",
  view: {
    template: "partials/form-step",
  },
  steps: [dashboardStep],
});

export const inboundCallJourney = journey({
  code: "inboundCallJourney",
  title: "Inbound Call Journey",
  path: "/receive-call",
  view: {
    template: "main/forms/form.njk",
  },
  steps: [searchClientStep],
});

export const caseJourney = journey({
  code: "case",
  title: "Case",
  path: "/case/:caseId",
  onAccess: [
    access({
      effects: [InboundCallEffects.LoadCase()],
    }),
    access({
      when: Data("case.thirdparty_details").match(Condition.IsRequired()),
      effects: [InboundCallEffects.LoadThirdPartyDetails()],
    }),
    access({
      when: Data("case.personal_details").match(Condition.IsRequired()),
      effects: [InboundCallEffects.LoadPersonalDetails()],
    }),
    access({
      when: Data("case.adaptation_details").match(Condition.IsRequired()),
      effects: [InboundCallEffects.LoadAdaptationDetails()],
    }),
  ],
  steps: [
    clientDetailsStep,
    addClientDetailsStep,
    addAddressStep,
    addressLookupStep1,
    addressLookupStep2,
    adaptationDetails,
    scopeStep,
    financialEligibilityStep,
    diversityStep,
    referCaseStep,
    caseHistoryStep,
  ],
});
