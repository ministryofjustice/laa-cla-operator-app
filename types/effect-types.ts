export interface EventCodesParams {
  eventKey: string;
  excludeEventCodes?: string[];
}

export interface AssignProviderParams {
  providerId: string;
  isManual?: boolean;
  isSPOR?: boolean;
  isUrgent?: boolean;
  notes?: string;
}
