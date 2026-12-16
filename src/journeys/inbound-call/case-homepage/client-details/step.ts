import {
  step,
  access,
  Data,
  Post,
  Condition,
  submit
} from "@ministryofjustice/hmpps-forge/core/authoring";
import { InboundCallEffects } from "#src/journeys/effects.js";
import { caseDetailsBlock } from "./block.js";
import { homepageBannerBlock } from "#src/journeys/helpers/homepageBanner.js";


export const clientCaseStep = step({
  code: "client-case-details",
  path: "/client-details",
  title: "Client Homepage",
  data: {
    placeHolderText: "XXXXX TBD",
  },
  reachability: { entryWhen: true },
  view: { template: "main/forms/case-form.njk" },
  blocks: [homepageBannerBlock, caseDetailsBlock],
  onAccess: [
    access({
      when: Data("case.thirdparty_details").match(Condition.IsRequired()),
      effects: [InboundCallEffects.LoadThirdPartyDetails()],
    }),
    access({
      when: Data("case.personal_details").match(Condition.IsRequired()),
      effects: [InboundCallEffects.LoadPersonalDetails()],
    }),
  ],
  onSubmission: [
    submit({
      when: Post("action").match(Condition.Equals("case-notes")),
      validate: true,
      onValid: {
        effects: [InboundCallEffects.saveClientNotes()],
      },
    }),
  ],
});

