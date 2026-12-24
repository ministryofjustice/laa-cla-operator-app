import { step } from "@ministryofjustice/hmpps-forge/core/authoring";
import {
  homepageBannerBlock,
  caseLogsComponent,
  submitCaseNotes,
  caseBadgesBlock,
} from "#src/journeys/helpers/components/index.js";
import { caseDetailsBlock } from "./block.js";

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
    caseLogsComponent,
    caseDetailsBlock,
  ],
  onSubmission: [submitCaseNotes],
});
