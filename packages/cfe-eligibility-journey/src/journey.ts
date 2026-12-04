import { journey, access, and, not, Request, Condition, redirect } from '@ministryofjustice/hmpps-forge/core/authoring'
import { FinancialEligibilityEffects } from './effects.js'
import { checkAnswersStep } from './checkAnswersPage/checkAnswersStep.js'
import { discardStep } from './discardChangesPage/discardChangesStep.js'
import { submissionReadyStep } from './submissionReadyPage/submissionReadyStep.js'
import { ControlledWorkEffects } from './controlledWork/controlledWorkEffects.js'
import { controlledWorkIncompleteStep } from './controlledWork/controlledWorkIncompleteStep.js'
import { immigrationOrAsylumStep } from './immigrationOrAsylumPage/immigrationOrAsylumStep.js'
import { under18ClrStep } from './under18ClrPage/under18ClrStep.js'
import { aggregatedMeansStep } from './aggregatedMeansPage/aggregatedMeansStep.js'
import { howToAggregateStep } from './howToAggregatePage/howToAggregateStep.js'
import { regularIncomeStep } from './regularIncomePage/regularIncomeStep.js'
import { underEighteenAssetsStep } from './underEighteenAssetsPage/underEighteenAssetsStep.js'
import { immigrationOrAsylumTypeStep } from './immigrationOrAsylumTypePage/immigrationOrAsylumTypeStep.js'
import { asylumSupportStep } from './asylumSupportPage/asylumSupportStep.js'
import { applicantStep } from './applicantPage/applicantStep.js'
import { dependantDetailsStep } from './dependantDetailsPage/dependantDetailsStep.js'
import { dependantIncomeStep } from './dependantIncomePage/dependantIncomeStep.js'
import { dependantIncomeDetailsStep } from './dependantIncomeDetailsPage/dependantIncomeDetailsStep.js'
import { employmentStatusStep } from './employmentStatusPage/employmentStatusStep.js'
import { incomeStep } from './controlledWorkIncomePage/incomeStep.js'
import { controlledWorkBenefitsStep } from './controlledWorkBenefitsPage/controlledWorkBenefitsStep.js'
import { benefitDetailsStep } from './benefitDetailsPage/benefitDetailsStep.js'
import { otherIncomeStep } from './otherIncomePage/otherIncomeStep.js'
import { partnerDetailsStep } from './partnerDetailsPage/partnerDetailsStep.js'
import { partnerEmploymentStatusStep } from './partnerEmploymentStatusPage/partnerEmploymentStatusStep.js'
import { partnerEmploymentIncomeStep } from './partnerEmploymentIncomePage/partnerEmploymentIncomeStep.js'
import { partnerBenefitsStep } from './partnerBenefitsPage/partnerBenefitsStep.js'
import { partnerBenefitDetailsStep } from './partnerBenefitDetailsPage/partnerBenefitDetailsStep.js'
import { partnerOtherIncomeStep } from './partnerOtherIncomePage/partnerOtherIncomeStep.js'
import { outgoingsStep } from './outgoingsPage/outgoingsStep.js'
import { partnerOutgoingsStep } from './partnerOutgoingsPage/partnerOutgoingsStep.js'
import { propertyStep } from './propertyPage/propertyStep.js'
import { propertyLandlordStep } from './propertyLandlordPage/propertyLandlordStep.js'
import { cannotUseServiceStep } from './propertyLandlordPage/cannotUseServiceStep.js'
import { sharedOwnershipHousingCostsStep } from './sharedOwnershipHousingCostsPage/sharedOwnershipHousingCostsStep.js'
import { mortgageOrLoanPaymentStep } from './mortgageOrLoanPaymentPage/mortgageOrLoanPaymentStep.js'
import { housingCostsStep } from './housingCostsPage/housingCostsStep.js'
import { propertyEntryStep } from './propertyEntryPage/propertyEntryStep.js'
import { additionalPropertyStep } from './additionalPropertyPage/additionalPropertyStep.js'
import { additionalPropertyDetailsStep } from './additionalPropertyDetailsPage/additionalPropertyDetailsStep.js'
import { partnerAdditionalPropertyStep } from './partnerAdditionalPropertyPage/partnerAdditionalPropertyStep.js'
import { partnerAdditionalPropertyDetailsStep } from './partnerAdditionalPropertyDetailsPage/partnerAdditionalPropertyDetailsStep.js'
import { assetsStep } from './assetsPage/assetsStep.js'
import { partnerAssetsStep } from './partnerAssetsPage/partnerAssetsStep.js'
import {
  clientDateOfBirthUsable,
  invalidDateOfBirthPath,
  invalidDateOfBirthStep,
  invalidDateOfBirthStepCode,
} from './invalidDateOfBirthPage/invalidDateOfBirthStep.js'

// Drafts are case-scoped in the session. Review and preparation only expose active-branch answers.
export const eligibilityJourney = journey({
  code: 'cfe-eligibility',
  title: 'Financial eligibility',
  path: '/cases/:caseId/cfe-eligibility/change',
  onAccess: [
    access({
      effects: [
        FinancialEligibilityEffects.LoadCaseDetails(),
        FinancialEligibilityEffects.CheckClientDateOfBirth(),
      ],
      next: [
        redirect({
          when: and(
            not(clientDateOfBirthUsable),
            Request.Path().not.match(Condition.Equals(invalidDateOfBirthPath)),
          ),
          goto: invalidDateOfBirthStepCode,
        }),
      ],
    }),
    access({
      when: clientDateOfBirthUsable,
      effects: [
        FinancialEligibilityEffects.RestoreCaseDraft(),
        ControlledWorkEffects.StartControlledWorkChange(),
        ControlledWorkEffects.RestoreControlledWorkAnswers(),
        FinancialEligibilityEffects.RestoreSubmissionError(),
        FinancialEligibilityEffects.SaveDiscardReturnPath(),
      ],
    }),
  ],
  view: { template: 'case_details/forge_forms/cfe-eligibility-form' },
  steps: [
    immigrationOrAsylumStep,
    invalidDateOfBirthStep,
    controlledWorkIncompleteStep,
    under18ClrStep,
    aggregatedMeansStep,
    howToAggregateStep,
    regularIncomeStep,
    underEighteenAssetsStep,
    immigrationOrAsylumTypeStep,
    asylumSupportStep,
    applicantStep,
    dependantDetailsStep,
    dependantIncomeStep,
    dependantIncomeDetailsStep,
    employmentStatusStep,
    incomeStep,
    controlledWorkBenefitsStep,
    benefitDetailsStep,
    otherIncomeStep,
    partnerDetailsStep,
    partnerEmploymentStatusStep,
    partnerEmploymentIncomeStep,
    partnerBenefitsStep,
    partnerBenefitDetailsStep,
    partnerOtherIncomeStep,
    outgoingsStep,
    partnerOutgoingsStep,
    propertyStep,
    propertyLandlordStep,
    cannotUseServiceStep,
    sharedOwnershipHousingCostsStep,
    mortgageOrLoanPaymentStep,
    housingCostsStep,
    propertyEntryStep,
    additionalPropertyStep,
    additionalPropertyDetailsStep,
    partnerAdditionalPropertyStep,
    partnerAdditionalPropertyDetailsStep,
    assetsStep,
    partnerAssetsStep,
    checkAnswersStep,
    discardStep,
    submissionReadyStep,
  ],
})