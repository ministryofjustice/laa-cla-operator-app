export interface Alert {
  variant: "information" | "success" | "warning" | "error";
  title: string;
  showTitleAsHeading: boolean;
  dismissible: boolean;
  text?: string;
  html?: string;
}
