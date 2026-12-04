import {
  Data,
  Item,
  Iterator,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import { Transformers } from "#src/journeys/transformers.js";
import { MOJTimeline } from "@ministryofjustice/hmpps-forge/moj-components";

export const caseLogsBlock = MOJTimeline({
  items: Data("eventLogs").each(
    Iterator.Map({
      label: { text: Item().value().pipe(Transformers.CaseLogCodeToLabel()) },
      datetime: { timestamp: Item().path("created"), type: "datetime" },
      byline: { text: Item().path("created_by") },
    }),
  ),
});
