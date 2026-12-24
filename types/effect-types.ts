export interface EventCodesParams {
  eventKey: string;
  excludeEventCodes?: string[];
}

export type DiversityStep = "gender" | "ethnicity" | "disability" | "review";
export const DIVERSITY_NEXT_STEP: Record<
  Exclude<DiversityStep, "review">,
  DiversityStep
> = {
  gender: "ethnicity",
  ethnicity: "disability",
  disability: "review",
};

export interface DiversityData {
  gender?: string;
  ethnicity?: string;
  disability?: string;
  sexualOrientation?: string;
  question?: DiversityStep;
}
