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
import { GovUKHeading } from "@ministryofjustice/hmpps-forge/govuk-components";

export const caseLogsComponent = CollectionBlock({
  visibleWhen: Data("caseHomepageEventLogs").match(Condition.IsRequired()),
  metadata: { region: "rhs" },
  collection: [
    GovUKHeading({
      size: "m",
      text: "Events timeline",
    }),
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
        `<a class="govuk-link events-timeline-view-more" href="/case/%1/case-history">View full timeline</a>`,
        Data("case.reference"),
      ),
    }),
  ],
});
