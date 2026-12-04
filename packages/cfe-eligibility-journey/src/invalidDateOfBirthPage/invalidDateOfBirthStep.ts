import { access, Condition, Data, Format, Params, redirect } from '@ministryofjustice/hmpps-forge/core/authoring'
import { HtmlBlock } from '@ministryofjustice/hmpps-forge/core/components'
import { GovUKBody, GovUKHeading } from '@ministryofjustice/hmpps-forge/govuk-components'
import { step, type StepDefinition } from '../authoring.js'
import { CLIENT_DATE_OF_BIRTH_USABLE_DATA_KEY } from '../clientAge.js'
import { CONTROLLED_WORK_STEP_CODES } from '../controlledWork/controlledWorkTypes.js'

export const invalidDateOfBirthStepCode = 'invalid-date-of-birth'
export const invalidDateOfBirthPath = Format(
  '/cases/%1/cfe-eligibility/change/invalid-date-of-birth',
  Params('caseId'),
)
export const clientDateOfBirthUsable = Data(CLIENT_DATE_OF_BIRTH_USABLE_DATA_KEY).match(Condition.Equals(true))

export const invalidDateOfBirthStep: StepDefinition = step({
  code: invalidDateOfBirthStepCode,
  path: '/invalid-date-of-birth',
  title: 'Check the client date of birth',
  reachability: { entryWhen: true },
  blocks: [
    GovUKHeading({ text: 'Check the client date of birth', size: 'l' }),
    GovUKBody({
      text: 'You must enter a valid date of birth in client details before you can check financial eligibility.',
    }),
    HtmlBlock({
      tag: 'a',
      classes: 'govuk-link',
      attributes: {
        href: [Format('/case/%1/add-client-details', Params('caseId'))],
      },
      content: 'Return to client details',
    }),
  ],
  onAccess: [
    access({
      next: [
        redirect({
          when: clientDateOfBirthUsable,
          goto: CONTROLLED_WORK_STEP_CODES.immigrationOrAsylum,
        }),
      ],
    }),
  ],
})
