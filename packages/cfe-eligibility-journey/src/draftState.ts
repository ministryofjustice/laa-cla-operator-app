import { createHash } from 'node:crypto'
import type { FinancialEligibilitySession } from './context.type.js'

export function controlledWorkFingerprint(session: FinancialEligibilitySession, caseId: string): string {
  return createHash('sha256').update(JSON.stringify([
    session.financialEligibilityDrafts?.[caseId],
    session.controlledWorkAnswers?.[caseId],
    session.casePatternDrafts?.[caseId],
  ])).digest('hex')
}

export function invalidatePreparedEligibilitySnapshot(
  session: FinancialEligibilitySession,
  caseId: string,
): void {
  if (session.preparedEligibilitySnapshots) {
    delete session.preparedEligibilitySnapshots[caseId]
  }
  const assessment = session.controlledWorkAssessments?.[caseId]
  if (assessment && assessment.fingerprint !== controlledWorkFingerprint(session, caseId)) {
    delete session.controlledWorkAssessments?.[caseId]
  }
}

export function clearEligibilitySubmissionError(
  session: FinancialEligibilitySession,
  caseId: string,
): void {
  if (session.eligibilitySubmissionErrors) {
    delete session.eligibilitySubmissionErrors[caseId]
  }
}
