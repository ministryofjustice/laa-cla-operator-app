import { access, Condition, Data, Format, Item, Iterator, Params, redirect } from '@ministryofjustice/hmpps-forge/core/authoring'
import { CollectionBlock, HtmlBlock } from '@ministryofjustice/hmpps-forge/core/components'
import { GovUKBody, GovUKDetails, GovUKHeading, GovUKSummaryList } from '@ministryofjustice/hmpps-forge/govuk-components'
import { step, type StepDefinition } from '../authoring.js'
import { FinancialEligibilityEffects } from '../effects.js'
import { CONTROLLED_WORK_DATA_KEYS } from '../controlledWork/controlledWorkEffects.js'

const isControlled = Data(CONTROLLED_WORK_DATA_KEYS.controlledJourney).match(Condition.Equals(true))

export const submissionReadyStep: StepDefinition = step({
  code: 'submission-ready',
  path: '/submission-ready',
  title: 'Submission ready',
  reachability: { entryWhen: true },
  blocks: [
    GovUKHeading({ text: 'Submission ready', size: 'l', visibleWhen: Data(CONTROLLED_WORK_DATA_KEYS.controlledJourney).not.match(Condition.Equals(true)) }),
    GovUKBody({
      text: 'No financial eligibility calculation has run, and no assessment has been saved. Your answers are held in this session only.',
      visibleWhen: Data(CONTROLLED_WORK_DATA_KEYS.controlledJourney).not.match(Condition.Equals(true)),
    }),
    HtmlBlock({
      tag: 'div',
      visibleWhen: isControlled,
      content: [
        GovUKHeading({ text: 'Financial eligibility result', size: 'l' }),
        GovUKBody({ text: 'This result has not been saved to the case. It is held in this session only.' }),
        GovUKHeading({ text: 'Overall result', size: 'm' }),
        GovUKBody({ text: Data('cfeOverallResult') }),
        GovUKHeading({ text: 'Proceeding outcomes', size: 'm' }),
        CollectionBlock({
          collection: Data('cfeProceedings').each(Iterator.Map([
            GovUKBody({ text: Format('%1 (%2): %3', Item().path('ccms_code'), Item().path('client_involvement_type'), Item().path('result')) }),
          ])),
        }),
        GovUKHeading({ text: 'Remarks and reasons', size: 'm' }),
        CollectionBlock({
          collection: Data('cfeRemarks').each(Iterator.Map([
            GovUKSummaryList({ rows: [{ key: { text: Item().path('label') }, value: { text: Item().path('detail') } }] }),
          ])),
        }),
        GovUKHeading({ text: 'Financial breakdown', size: 'm' }),
        CollectionBlock({
          collection: Data('cfeBreakdown').each(Iterator.Map([
            GovUKSummaryList({ rows: [{ key: { text: Item().path('label') }, value: { text: Item().path('amount') } }] }),
          ])),
        }),
        GovUKDetails({
          summaryText: 'Inspect CFE request and response',
          visibleWhen: Data('cfeInspectionEnabled').match(Condition.Equals(true)),
          content: [
            GovUKHeading({ text: 'Request', size: 's' }),
            GovUKBody({ text: Data('cfeRequestJson') }),
            GovUKHeading({ text: 'Response', size: 's' }),
            GovUKBody({ text: Data('cfeResponseJson') }),
          ],
        }),
      ],
    }),
    HtmlBlock({
      tag: 'a',
      classes: 'govuk-link',
      attributes: { href: [Format('/cases/%1/cfe-eligibility/change/check-answers', Params('caseId'))] },
      content: 'Return to check your answers',
    }),
    HtmlBlock({
      tag: 'a',
      classes: 'govuk-link',
      attributes: { href: [Format('/case/%1/add-client-details', Params('caseId'))] },
      content: 'Return to client details',
    }),
  ],
  onAccess: [
    access({
      effects: [FinancialEligibilityEffects.CheckPreparedSubmission()],
      next: [
        redirect({
          when: Data('preparedSubmissionExists').not.match(Condition.Equals(true)),
          goto: 'check-answers',
        }),
      ],
    }),
  ],
})
