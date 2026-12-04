import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import { GovUKHeading, GovUKDetails } from "@ministryofjustice/hmpps-forge/govuk-components";
import { Data } from "@ministryofjustice/hmpps-forge/core/authoring";

export const guidanceBlock = CollectionBlock({
  collection: [
    GovUKHeading({ text: "Guidance", size: "m" }),
    GovUKDetails({
      summaryText: "Placeholder text placeholder text",
      text: "This is a placeholder description of the thing you just opened. It should be standard body or paragraph text and only the bracketed text should be the open link. (Open in a new tab)"
    }),
    GovUKDetails({
      summaryText: "Placeholder text",
      text: "This is a placeholder description of the thing you just opened. It should be standard body or paragraph text and only the bracketed text should be the open link. (Open in a new tab)"
    }),
    GovUKDetails({
      summaryText: "This stress-tests a placeholder heading that is long and has to break over two lines",
      text: "This is a placeholder description of the thing you just opened. It should be standard body or paragraph text and only the bracketed text should be the open link. (Open in a new tab)"
    }),
    GovUKDetails({
      summaryText: Data("guidance.title"),
      html: Data("guidance.body")
    })
  ]
});
