import {
  step,
  access,
  Data,
  Condition,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import { caseSuspensionAlert } from "#src/journeys/helpers/caseSuspensionAlert.js";
import { InboundCallEffects } from "#src/journeys/effects.js";
import { caseDetailsBlock } from "./block.js";
import { caseLogsComponent } from "#src/journeys/helpers/caseLogsComponent.js";
import { homepageBannerBlock } from "#src/journeys/helpers/homepageBanner.js";
import { submitCaseNotes } from "#src/journeys/helpers/caseNotes.js";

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
    caseSuspensionAlert,
    caseLogsComponent,
    caseDetailsBlock,
  ],
  onAccess: [
    access({
      when: Data("case.thirdparty_details").match(Condition.IsRequired()),
      effects: [InboundCallEffects.LoadThirdPartyDetails()],
    }),
    access({
      when: Data("case.personal_details").match(Condition.IsRequired()),
      effects: [InboundCallEffects.LoadPersonalDetails()],
    }),
    access({
      effects: [InboundCallEffects.LoadCaseEventLogs()],
    }),
  ],
  onSubmission: [submitCaseNotes],
});
