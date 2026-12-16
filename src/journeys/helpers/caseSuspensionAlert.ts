
import { MOJAlert } from "@ministryofjustice/hmpps-forge/moj-components";

export const caseSuspensionAlert = MOJAlert({
    metadata: {
        region: "pageHeader"
    },
    alertVariant: "information",
    showTitleAsHeading: true,
    headingTag: "h4",
    title: "Case suspended",
    html: "<p>This case is currently suspended.</p>"
});