import {
  Data,
  Format,
  Item,
  Iterator,
  Condition,
} from "@ministryofjustice/hmpps-forge/core/authoring";
import { Transformers } from "#src/journeys/transformers.js";
import { MOJTimeline } from "@ministryofjustice/hmpps-forge/moj-components";
import {
  HtmlBlock,
  CollectionBlock,
} from "@ministryofjustice/hmpps-forge/core/components";

export const caseLogsBlocks = CollectionBlock({
  collection: [
    MOJTimeline({
      items: Data("caseHomepageEventLogs").each(
        Iterator.Map({
          label: {
            text: Item().value().pipe(Transformers.CaseLogCodeToLabel()),
          },
          datetime: { timestamp: Item().path("created"), type: "datetime" },
          byline: { text: Item().path("created_by") },
        }),
      ),
    }),
    HtmlBlock({
      visibleWhen: Data("caseHomepageEventLogs").match(Condition.IsRequired()),
      content: Format(
        `<a class="govuk-link" href="/case/%1/history">See completed Eevents timeline</a>`,
        Data("case.id"),
      ),
    }),
  ],
});
