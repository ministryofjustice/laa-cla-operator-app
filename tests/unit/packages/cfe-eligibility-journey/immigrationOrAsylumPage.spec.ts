import { expect } from 'chai'
import { eligibilityJourney } from '#packages/cfe-eligibility-journey/src/journey.js'
import { controlledWorkCheckAnswersBlocks } from '#packages/cfe-eligibility-journey/src/checkAnswersPage/controlledWorkCheckAnswersBlock.js'
import { CONTROLLED_WORK_STEP_CODES as STEPS } from '#packages/cfe-eligibility-journey/src/controlledWork/controlledWorkTypes.js'
import { Browser, COMPLETE, SINGLE_CLIENT } from './support/changeAnswersJourney.js'

describe('Derived matter answer', () => {
  it('does not render the matter question or a check-answers card', () => {
    expect(JSON.stringify(eligibilityJourney)).not.to.include('Is this an immigration or asylum matter?')
    expect(JSON.stringify(controlledWorkCheckAnswersBlocks)).not.to.include('Is this an immigration or asylum matter?')
    expect(JSON.stringify(controlledWorkCheckAnswersBlocks)).not.to.include('Immigration or asylum matter')
  })

  it('starts adults at applicant and minors at CLR, persisting the derived answer', async () => {
    for (const [dob, expected] of [['1990-01-01', STEPS.applicant], ['2020-01-01', STEPS.under18Clr]] as const) {
      const user = new Browser(dob)
      const outcome = await user.open(STEPS.immigrationOrAsylum)
      expect(outcome.step).to.equal(expected)
      expect(user.savedAnswers['immigration-or-asylum']).to.equal('no')
      expect(user.session.financialEligibilityDrafts.CASE1['immigration-or-asylum']).to.equal('no')
    }
  })

  it('corrects a stale answer on resume and retains applicable financial answers', async () => {
    const user = new Browser().seed({
      ...SINGLE_CLIENT,
      'immigration-or-asylum': 'yes',
      'immigration-or-asylum-type': 'asylum',
      'asylum-support': 'yes',
    })
    const outcome = await user.open(STEPS.immigrationOrAsylum)
    expect(outcome.step).to.equal(COMPLETE)
    expect(user.savedAnswers).to.deep.equal(SINGLE_CLIENT)
  })

  it('ignores a submitted yes and continues on the non-immigration route', async () => {
    const user = new Browser()
    await user.open(STEPS.applicant)
    await user.submit(STEPS.applicant, {
      'immigration-or-asylum': 'yes',
      partner: 'no',
      passporting: 'yes',
    })
    expect(user.savedAnswers).to.include({ 'immigration-or-asylum': 'no', partner: 'no', passporting: 'yes' })
    expect(user.answers).not.to.have.property('immigration-or-asylum-type')
    expect(user.answers).not.to.have.property('asylum-support')
  })
})
