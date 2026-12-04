import {
  step,
  access,
  Data,
  Condition,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import { caseHomepageBlock } from "./block.js";
import { InboundCallEffects } from "#src/journeys/effects.js";
import { guidanceBlock } from "./blocks/guidanceBlock.js";

export const clientCaseStep = step({
  code: "client-case-details",
  path: "/case-homepage",
  title: "Client Homepage",
  data: {
    placeHolderText: "XXXXX TBD",
  },

  reachability: { entryWhen: true },
  view: { template: "main/case-homepage.njk" },
  blocks: [caseHomepageBlock, guidanceBlock],
  onAccess: [
    access({
      when: Data("case.thirdparty_details").match(Condition.IsRequired()),
      effects: [InboundCallEffects.LoadThirdPartyDetails()],
    }),
    access({
      effects: [InboundCallEffects.LoadGuidance(["third_party"])],
    }),
    access({
      when: Data("case.personal_details").match(Condition.IsRequired()),
      effects: [InboundCallEffects.LoadPersonalDetails()],
    }),
    access({
      effects: [InboundCallEffects.LoadGuidance(["third_party"])],
    }),
  ],
});
