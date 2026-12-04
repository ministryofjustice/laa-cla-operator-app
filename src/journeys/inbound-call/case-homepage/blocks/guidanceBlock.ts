import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import {
  GovUKHeading,
  GovUKDetails,
} from "@ministryofjustice/hmpps-forge/govuk-components";
import {
  Data,
  Iterator,
  Answer,
  Item,
} from "@ministryofjustice/hmpps-forge/core/authoring";

const guidanceNotes = Data("guidanceNotes");

console.log("Guidance", guidanceNotes);
export const guidanceBlock = CollectionBlock({
  collection: [
    GovUKHeading({ text: "Guidance", size: "m" }),
    // These 2 GovUKDetails are placeholders for testing purposes
    GovUKDetails({
      summaryText: "Placeholder text placeholder text",
      text: "This is a placeholder description of the thing you just opened. It should be standard body or paragraph text and only the bracketed text should be the open link. (Open in a new tab)",
    }),
    GovUKDetails({
      summaryText:
        "This stress-tests a placeholder heading that is long and has to break over two lines",
      text: "This is a placeholder description of the thing you just opened. It should be standard body or paragraph text and only the bracketed text should be the open link. (Open in a new tab)",
    }),
    // This is the real backend one, but Guidance is not currently suitable for A&R
    // TODO: Once suitable, replace placeholders with real guidance replacing the params at Step level
    CollectionBlock({
      collection: Data("guidanceNotes").each(
        Iterator.Map(
          GovUKDetails({
            summaryText: Item().path("title"),
            html: Item().path("body"),
          }),
        ),
      ),
    }),
  ],
});
