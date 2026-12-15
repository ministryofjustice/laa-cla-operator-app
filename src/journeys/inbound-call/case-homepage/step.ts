import { step,submit } from "@ministryofjustice/hmpps-forge/core/authoring";
import { notesBlock,clientHomeBlock } from "../case-homepage/block.js";
import { InboundCallEffects } from "#src/journeys/effects.js";

export const clientCaseStep = step({
  code: "client-case-details",
  path: "/case-homepage",
  title: "Client Homepage",

  reachability: { entryWhen: true },
  view: { template: "main/case-homepage.njk" },
  blocks: [notesBlock,clientHomeBlock],
    onSubmission: [
    submit({
      validate: true,
      onValid: {
        //Add the correct effects for the call
        effects: [],
        
      },
    }),
  ],
});
