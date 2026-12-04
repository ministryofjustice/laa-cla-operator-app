import { step, submit, redirect, access, Condition, Data, Format, Params } from '@ministryofjustice/hmpps-forge/core/authoring'
import { checkYourAnswersForgeJourneyActions } from '../commonBlocks.js'
import { FinancialEligibilityEffects } from '../effects.js'
import type { StepDefinition } from '../authoring.js'
import { GovUKInsetText } from '@ministryofjustice/hmpps-forge/govuk-components'
import { ControlledWorkEffects } from '../controlledWork/controlledWorkEffects.js'
import { controlledWorkCheckAnswersBlocks } from './controlledWorkCheckAnswersBlock.js'

export const checkAnswersStepCode = 'check-answers'

export const checkAnswersStep: StepDefinition = step({
  code: checkAnswersStepCode,
  path: '/check-answers',
  title: 'Check your answers',
  reachability: { entryWhen: true },
  blocks: [
    GovUKInsetText({ text: Data('cfeSubmissionError'), visibleWhen: Data('cfeSubmissionError').match(Condition.IsRequired()) }),
    ...controlledWorkCheckAnswersBlocks, checkYourAnswersForgeJourneyActions,
  ],
  onAccess: [
    access({
      effects: [
        ControlledWorkEffects.PrepareCheckAnswers(),
        FinancialEligibilityEffects.ValidateDraftAnswers(),
        ControlledWorkEffects.EndControlledWorkChange(),
      ],
      next: [
        redirect({
          when: Data('submissionMissingStep').match(Condition.IsRequired()),
          goto: Format('/cases/%1/cfe-eligibility/change/%2', Params('caseId'), Data('submissionMissingStep')),
        }),
      ],
    }),
  ],
  onSubmission: [
    submit({
      validate: false,
      onAlways: {
        effects: [
          FinancialEligibilityEffects.PrepareSubmission(),
        ],
        next: [
          redirect({
            when: Data('submissionMissingStep').match(Condition.IsRequired()),
            goto: Format('/cases/%1/cfe-eligibility/change/%2', Params('caseId'), Data('submissionMissingStep')),
          }),
          redirect({
            when: Data('cfeSubmissionFailed').match(Condition.Equals(true)),
            goto: 'check-answers',
          }),
          redirect({
            goto: 'submission-ready',
          }),
        ],
      },
    }),
  ],
})