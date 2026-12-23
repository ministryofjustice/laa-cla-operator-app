import {
  Data,
  Post,
  Condition,
  Format,
  access,
  redirect,
  step,
  submit,
  or,
} from "@ministryofjustice/hmpps-forge/core/authoring";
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
      when: or(
        Post("scopeCategory").match(Condition.IsRequired()),
        Post("action").match(Condition.Equals("scope-next")),
      ),
      validate: true,
      onValid: {
        effects: [InboundCallEffects.MoveScopeDown()],
        next: [
          redirect({ goto: Format("/case/%1/scope", Data("case.reference")) }),
        ],
      },
    }),
    submit({
      when: Post("action").match(Condition.Equals("scope-back")),
      validate: false,
      onValid: {
        effects: [InboundCallEffects.MoveScopeUp()],
        next: [
          redirect({ goto: Format("/case/%1/scope", Data("case.reference")) }),
        ],
      },
    }),
    submit({
      when: Post("action").match(Condition.Equals("restart-scope")),
      validate: false,
      onValid: {
        effects: [InboundCallEffects.DeleteScopeDiagnosis()],
        next: [
          redirect({ goto: Format("/case/%1/scope", Data("case.reference")) }),
        ],
      },
    }),
  ],
});
