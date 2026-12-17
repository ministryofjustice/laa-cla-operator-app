import { CollectionBlock } from "@ministryofjustice/hmpps-forge/core/components";
import {
  GovUKSummaryList,
  GovUKLinkButton,
} from "@ministryofjustice/hmpps-forge/govuk-components";
import { toRows } from "#src/journeys/helpers/components/summaryListRowBuilder.js";
import {
  Data,
  Format,
  Condition,
  type ChainableGenerator,
  Transformer,
} from "@ministryofjustice/hmpps-forge/core/authoring";

import { Transformers } from "#src/journeys/transformers.js";
import { caseSubNavigation } from "../../../helpers/components/navigationComponent.js";

/**
 * Get Client Details URL for a specific section
 * @param {string} section - The section of the client details to link to.
 * @returns {ChainableGenerator} - The URL for the specified client details section.
 */
const clientDetailsUrl = (section: string): ChainableGenerator =>
  Format("/case/%1/client-details#%2", Data("case.reference"), section);
const clientAddressLookupUrl = Format(
  "/case/%1/address-lookup",
  Data("case.reference"),
);

const clientPersonalDetailsBlock = CollectionBlock({
  collection: [
    GovUKSummaryList({
      card: { title: { text: "Client details" } },
      rows: [
        ...toRows({
          label: "Name",
          value: Data("personalDetails.full_name"),
          link: clientDetailsUrl("fullName"),
        }),
        ...toRows({
          label: "Date of birth",
          value: Data("personalDetails.dob").pipe(
            Transformers.DobToDate(),
            Transformer.Date.Format("D MMMM YYYY"),
          ),
          link: clientDetailsUrl("dateOfBirth"),
        }),
        ...toRows({
          label: "Phone number",
          value: Data("personalDetails.mobile_phone"),
          link: clientDetailsUrl("phoneNumber"),
          transformer: Transformers.PhoneNumber(),
        }),
        ...toRows({
          label: "Safe to call?",
          enterLabel: "Enter safe to call",
          value: Data("personalDetails.safe_to_contact"),
          valueKey: "html",
          link: clientDetailsUrl("safeToCall"),
          transformer: Transformers.SafeToCallText(),
        }),
        ...toRows({
          label: "Withheld numbers accepted?",
          enterLabel: "Enter withheld numbers are accepted",
          value: Data("placeHolderText"),
          link: clientDetailsUrl("acceptsWithheldCalls"),
        }),
        ...toRows({
          label: "Email address",
          value: Data("personalDetails.email"),
          link: clientDetailsUrl("email"),
        }),
        ...toRows({
          label: "Address",
          value: Data("personalDetails.street"),
          link: clientAddressLookupUrl,
          transformer: Transformers.Concat(
            ", ",
            Data("personalDetails.postcode"),
          ),
        }),
      ],
    }),
  ],
});

const thirdPartySummaryBlock = CollectionBlock({
  collection: [
    GovUKSummaryList({
      visibleWhen: Data("case.thirdparty_details").match(
        Condition.IsRequired(),
      ),
      card: { title: { text: "Third party details" } },
      rows: [
        ...toRows({
          label: "Name",
          value: Data("thirdparty.personal_details.full_name"),
          link: "#",
        }),
        ...toRows({
          label: "Phone number",
          value: Data("thirdparty.personal_details.mobile_phone"),
          link: "#",
        }),
        ...toRows({
          label: "Email address",
          value: Data("thirdparty.personal_details.email"),
          link: "#",
        }),
        ...toRows({
          label: "Address",
          value: Data("thirdparty.personal_details.street"),
          link: "#",
        }),
        ...toRows({
          label: "Relationship to client",
          value: Data("thirdparty.personal_relationship"),
          link: "#",
        }),
        ...toRows({
          label: "Password",
          value: Data("thirdparty.pass_phrase"),
          link: "#",
        }),
        ...toRows({
          label: "Password exemption",
          value: Data("thirdparty.notes"),
          link: "#",
        }),
        ...toRows({
          label: "Has agent spoken to client?",
          value: Data("thirdparty.notes"),
          link: "#",
        }),
      ],
    }),
    GovUKSummaryList({
      visibleWhen: Data("case.thirdparty_details").not.match(
        Condition.IsRequired(),
      ),
      card: { title: { text: "Third party details" } },
      rows: [
        {
          key: { text: "Third party" },
          value: {
            html: '<a href="#" class="govuk-link">Enter details</a>',
          },
        },
      ],
    }),
  ],
});

export const caseDetailsBlock = CollectionBlock({
  collection: [
    caseSubNavigation("client-details"),
    clientPersonalDetailsBlock,
    thirdPartySummaryBlock,
    GovUKLinkButton({
      text: "Continue to scope",
      href: "./scope",
    }),
  ],
});
