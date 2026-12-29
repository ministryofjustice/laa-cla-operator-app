import { expect } from 'chai';
import {
  calculateAge,
  parseIsoDate,
  ukCalendarDate,
} from '#packages/cfe-eligibility-journey/src/clientAge.js';

// Midday UTC, so the UK date is the same whether or not British Summer Time applies
const at = (isoDate: string): Date => new Date(`${isoDate}T12:00:00Z`);

describe('Client age from date of birth', () => {
  describe('parseIsoDate', () => {
    it('parses a valid ISO date', () => {
      expect(parseIsoDate('1980-05-14')).to.deep.equal({ year: 1980, month: 5, day: 14 });
    });

    it('rejects missing, malformed and impossible dates', () => {
      expect(parseIsoDate(undefined)).to.equal(null);
      expect(parseIsoDate(null)).to.equal(null);
      expect(parseIsoDate('')).to.equal(null);
      expect(parseIsoDate('14/05/1980')).to.equal(null);
      expect(parseIsoDate('1980-5-14')).to.equal(null);
      expect(parseIsoDate('2023-02-29')).to.equal(null);
      expect(parseIsoDate('1980-13-01')).to.equal(null);
    });
  });

  describe('ukCalendarDate', () => {
    it('uses the UK date rather than the UTC date', () => {
      // 23:30 UTC on 30 June is 00:30 on 1 July in British Summer Time
      expect(ukCalendarDate(new Date('2026-06-30T23:30:00Z'))).to.deep.equal({ year: 2026, month: 7, day: 1 });
      expect(ukCalendarDate(new Date('2026-12-31T23:30:00Z'))).to.deep.equal({ year: 2026, month: 12, day: 31 });
    });
  });

  describe('calculateAge', () => {
    it('turns 18 on the 18th birthday, not the day before', () => {
      expect(calculateAge('2008-10-23', at('2026-10-22'))).to.equal(17);
      expect(calculateAge('2008-10-23', at('2026-10-23'))).to.equal(18);
    });

    it('turns 60 on the 60th birthday, not the day before', () => {
      expect(calculateAge('1966-10-23', at('2026-10-22'))).to.equal(59);
      expect(calculateAge('1966-10-23', at('2026-10-23'))).to.equal(60);
    });

    it('treats a 29 February birthday as 1 March in non-leap years', () => {
      expect(calculateAge('2008-02-29', at('2026-02-28'))).to.equal(17);
      expect(calculateAge('2008-02-29', at('2026-03-01'))).to.equal(18);
      expect(calculateAge('1964-02-29', at('2024-02-29'))).to.equal(60);
    });

    it('returns null for a missing, invalid or future date of birth', () => {
      expect(calculateAge(undefined, at('2026-10-23'))).to.equal(null);
      expect(calculateAge('not-a-date', at('2026-10-23'))).to.equal(null);
      expect(calculateAge('2026-10-24', at('2026-10-23'))).to.equal(null);
    });

    it('returns 0 for a client born today', () => {
      expect(calculateAge('2026-10-23', at('2026-10-23'))).to.equal(0);
    });
  });
});
