import {
  Condition,
  Data,
  Format,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import { MOJAlert } from "@ministryofjustice/hmpps-forge/moj-components";
import { Transformers } from "#src/journeys/transformers.js";

export const caseSuspensionAlertBlock = MOJAlert({
  metadata: {
    region: "lhs",
  },
  alertVariant: "information",
  showTitleAsHeading: true,
  headingTag: "h4",
  title: Format(
    "Case status: %1",
    Data("currentCaseEventLog").pipe(Transformers.CaseSuspensionStatus()),
  ),
  html: Data("currentCaseEventLog").pipe(Transformers.CaseSuspensionReason()),
  classes: "case-suspension-alert",
  visibleWhen: Data("currentCaseEventLog.event_type").match(
    Condition.Equals("suspend_case"),
  ),
});
