export interface EventCodesParams {
  eventKey: string;
  excludeEventCodes?: string[];
}

export type DiversityStep = "gender" | "ethnicity" | "disability" | "sexualOrientation" | "save";
export const DIVERSITY_NEXT_STEP: Record<Exclude<DiversityStep, "save">, DiversityStep> = {
  gender: "ethnicity",
  ethnicity: "disability",
  disability: "sexualOrientation",
  sexualOrientation: "save",
};

export interface DiversityData {
  gender?: string;
  ethnicity?: string;
  disability?: string;
  sexualOrientation?: string;
  question?: DiversityStep
}