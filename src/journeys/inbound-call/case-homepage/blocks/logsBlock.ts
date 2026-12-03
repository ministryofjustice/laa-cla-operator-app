import { Data, Item, Iterator } from "@ministryofjustice/hmpps-forge/core/authoring";
import { MOJTimeline } from "@ministryofjustice/hmpps-forge/moj-components";

export const caseLogsBlock = MOJTimeline({
  items: Data("eventLogs").each(
    Iterator.Map({
      label: { text: Item().path("description") },
      datetime: { timestamp: Item().path("created"), type: "datetime" },
      byline: { text: Item().path("created_by") },
    }),
  ),
});