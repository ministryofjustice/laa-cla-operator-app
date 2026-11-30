import { step, access } from "@ministryofjustice/hmpps-forge/core/authoring";
import { InboundCallEffects } from "#src/journeys/effects.js";
import { clientHomeBlock } from "../case-homepage/block.js";
import { clientHomePersonalDetailsBlock } from "../case-homepage/client-details-block.js";

export const clientCaseStep = step({
  code: "client-case-details",
  path: "/case-homepage",
  title: "Client Homepage",
  data: {
    placeHolderText: "XXXXX TBD",
  },

  reachability: { entryWhen: true },
  view: { template: "main/case-homepage.njk" },
  blocks: [clientHomeBlock, clientHomePersonalDetailsBlock],
  onAccess: [
    access({
      effects: [InboundCallEffects.LoadPersonalDetails()],
    }),
  ],
});
