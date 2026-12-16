import {
  Data,
  Post,
  Condition,
  Format,
  access,
  redirect,
  step,
  submit,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import {
  GovUKBody,
  GovUKHeading,
  GovUKLinkButton,
} from "@ministryofjustice/hmpps-forge/govuk-components";
import { scopePageBlock } from "./block.js";
import {
  homepageBannerBlock,
  submitCaseNotes,
  caseBadgesBlock,
} from "#src/journeys/helpers/components/index.js";
import { InboundCallEffects } from "#src/journeys/effects.js";

export const scopeStep = step({
  code: "case-scope",
  path: "/scope",
  title: "Category of law",
  reachability: {
    entryWhen: true,
  },
  view: {
    template: "main/forms/case-form.njk",
  },
  blocks: [homepageBannerBlock, caseBadgesBlock, scopePageBlock],
  onAccess: [
    access({
      effects: [InboundCallEffects.LoadScopeDiagnosis()],
    }),
  ],
  onSubmission: [
    submitCaseNotes,
    submit({
      when: Post("action").match(Condition.Equals("create-scope-diagnosis")),
      validate: true,
      onValid: {
        effects: [InboundCallEffects.CreateScopeDiagnosis()],
        next: [
          redirect({
            goto: Format("/case/%1/scope", Data("case.reference")),
          }),
        ],
      },
    }),
  ],
});

export const scopePlaceholderStep = step({
  code: "case-scope-assessment",
  path: "/scope/assessment",
  title: "Scoping journey",
  reachability: {
    entryWhen: true,
  },
  view: {
    template: "main/forms/case-form.njk",
  },
  blocks: [
    homepageBannerBlock,
    caseBadgesBlock,
    GovUKHeading({
      text: "Scoping journey",
      size: "m",
    }),
    GovUKBody({
      text: "This is a placeholder. Category scoping journeys are not available in this proof of concept.",
    }),
    GovUKLinkButton({
      text: "Back to category of law",
      href: Format("/case/%1/scope", Data("case.reference")),
    }),
  ],
});
