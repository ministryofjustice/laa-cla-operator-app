import { step, access } from "@ministryofjustice/hmpps-forge/core/authoring";
import { clientHomeBlock, clientLanguageRequirementsBlock } from "../case-homepage/block.js";
import { InboundCallEffects } from "#src/journeys/effects.js";

export const clientCaseStep = step({
  code: "client-case-details",
  path: "/case-homepage",
  title: "Client Homepage",
    onAccess: [
    access({
      effects: [InboundCallEffects.LoadAdaptationDetails()],
    }),
  ],
  reachability: { entryWhen: true },
  view: { template: "main/case-homepage.njk" },
  blocks: [clientHomeBlock, clientLanguageRequirementsBlock],
});
