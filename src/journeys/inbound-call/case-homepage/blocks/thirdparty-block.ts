import { Data, Condition } from "@ministryofjustice/hmpps-forge/core/authoring";
import { GovUKSummaryList } from "@ministryofjustice/hmpps-forge/govuk-components";
import { toRows } from "../../../helpers/summaryListRowBuilder.js";

export const thirdPartySummaryBlock = [
  GovUKSummaryList({
    visibleWhen: Data("case.thirdparty_details").match(Condition.IsRequired()),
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
];
