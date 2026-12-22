import { access, redirect } from '@ministryofjustice/hmpps-forge/core/authoring'
import { step, type StepDefinition } from '../authoring.js'
import { CONTROLLED_WORK_STEP_CODES } from '../controlledWork/controlledWorkTypes.js'
import { controlledWorkIncompleteStepCode } from '../controlledWork/controlledWorkIncompleteStep.js'

export const immigrationOrAsylumStep: StepDefinition = step({
  code: CONTROLLED_WORK_STEP_CODES.immigrationOrAsylum,
  path: '/immigration-or-asylum',
  title: 'Continue financial eligibility',
  reachability: { entryWhen: true },
  blocks: [],
  onAccess: [access({ next: [redirect({ goto: controlledWorkIncompleteStepCode })] })],
})
