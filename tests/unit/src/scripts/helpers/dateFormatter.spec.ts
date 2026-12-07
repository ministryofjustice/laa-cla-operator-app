/**
 * @description Tests for the utility function formatDate works as expected
 */

import { expect } from "chai";
import {
  formatDate,
  dateStringFromThreeFields,
  formatLongFormDate,
} from "#src/scripts/helpers/dateFormatter.js";

describe("formatDate()", () => {
  it("formats a valid ISO date string correctly", () => {
    expect(formatDate("1986-01-06T00:00:00Z")).to.equal("6 Jan 1986");
    expect(formatDate("2023-07-28")).to.equal("28 Jul 2023");
  });

  it("formats dates with single-digit days without leading zero", () => {
    expect(formatDate("2023-02-05")).to.equal("5 Feb 2023");
  });

  it("handles invalid date strings by returning the original input", () => {
    expect(formatDate("invalid-date")).to.equal("invalid-date");
    expect(formatDate("")).to.equal("");
  });
});

describe("dateStringFromThreeFields()", () => {
  it("pads single-digit day and month values", () => {
    expect(dateStringFromThreeFields("6", "1", "1986")).to.equal("1986-01-06");
  });

  it("leaves already double-digit day and month values unchanged", () => {
    expect(dateStringFromThreeFields("28", "12", "2023")).to.equal(
      "2023-12-28",
    );
  });
});

describe("formatLongFormDate", () => {
  it("should format datetime string to long form correctly", () => {
    const date = "2026-01-06T11:29:00Z";
    const formattedDate = formatLongFormDate(date);
    expect(formattedDate).to.equal("6 January 2026 at 11:29am");
  });
  it("should format date string to long form correctly", () => {
    const date = "2026-01-06";
    const formattedDate = formatLongFormDate(date);
    expect(formattedDate).to.equal("6 January 2026 at 12:00am");
  });
  it("should return the original string for an invalid date", () => {
    const date = "not-a-date";
    expect(formatLongFormDate(date)).to.equal(date);
  });
});
