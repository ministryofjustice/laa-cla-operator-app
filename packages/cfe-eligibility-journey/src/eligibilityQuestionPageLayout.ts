import { GovUKButton, GovUKGridRow } from '@ministryofjustice/hmpps-forge/govuk-components'
import type { BlockDefinition } from '@ministryofjustice/hmpps-forge/core/components'
import { eligibilitySubmissionError } from './commonBlocks.js'

interface ControlledWorkQuestionPageOptions {
  questionBlocks: BlockDefinition[]
  /** Accepted for existing page definitions; no longer displayed. */
  guidanceBlocks: BlockDefinition[]
  continueButtonText?: string
}

/**
 * Places a controlled-work question form in the shared single-column layout.
 * @param {ControlledWorkQuestionPageOptions} options Question blocks and optional continue-button text
 * @returns {BlockDefinition} The standard controlled-work question layout
 */
export function eligibilityQuestionPageLayout({
  questionBlocks,
  continueButtonText = 'Save and continue',
}: ControlledWorkQuestionPageOptions): BlockDefinition {
  return GovUKGridRow({
    columns: [
      {
        width: 'full',
        blocks: [eligibilitySubmissionError, ...questionBlocks, GovUKButton({ text: continueButtonText })],
      },
    ],
  })
}
