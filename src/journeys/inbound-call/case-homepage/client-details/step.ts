import { step, access } from "@ministryofjustice/hmpps-forge/core/authoring";
import {
  homepageBannerBlock,
  caseLogsComponent,
  submitCaseNotes,
  caseBadgesBlock,
} from "#src/journeys/helpers/components/index.js";
import { caseSuspensionAlertBlock } from "#src/journeys/helpers/components/caseSuspensionAlert.js";
import { caseDetailsBlock } from "./block.js";
import { InboundCallEffects } from "#src/journeys/effects.js";

export const clientCaseStep = step({
  code: "client-case-details",
  path: "/client-details",
  title: "Client Homepage",
  data: {
    placeHolderText: "XXXXX TBD",
  },
  reachability: { entryWhen: true },
  view: { template: "main/forms/case-form.njk" },
  blocks: [
    homepageBannerBlock,
    caseBadgesBlock,
    caseSuspensionAlertBlock,
    caseLogsComponent,
    caseDetailsBlock,
  ],
  onAccess: [
    access({
      effects: [InboundCallEffects.LoadCaseEventLogs()],
    }),
  ],
  onSubmission: [submitCaseNotes],
});
