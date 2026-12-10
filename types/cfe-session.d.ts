import type { CfeAssessmentResponse } from "#src/services/cfeClient.js";
import type { ControlledWorkCfeAssessmentRequest } from "#src/services/cfeControlledWorkPayloadTypes.js";

declare module "express-session" {
  interface Session {
    controlledWorkAssessments?: Record<
      string,
      {
        assessmentId: string;
        clientDateOfBirth: string;
        fingerprint: string;
        submissionDate: string;
        request: ControlledWorkCfeAssessmentRequest;
        response: CfeAssessmentResponse;
      }
    >;
    controlledWorkSubmissionErrors?: Record<string, string>;
  }
}
