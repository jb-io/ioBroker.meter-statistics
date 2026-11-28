/**
 * This is a dummy TypeScript test file using chai and mocha
 *
 * It's automatically excluded from npm and its build output is excluded from both git and npm.
 * It is advised to test all your modules with accompanying *.test.ts-files
 */

import { expect } from 'chai';
import Period from '../src/period';
import { daysBetween, setNow, useTimeZone } from './helpers/period';
// import { functionToTest } from "./moduleToTest";

describe('Period Calculator', () => {

    const testCaseData = [
        {
            startOfPeriodString: '2001-01-01 00:00:00',
            daysInYear: 365,
            daysSinceStartOfPeriod: 5,
        },
        {
            startOfPeriodString: '2000-01-01 00:00:00',
            daysInYear: 366,
            daysSinceStartOfPeriod: 100,
        },
    ];

    for (const {startOfPeriodString, daysInYear, daysSinceStartOfPeriod} of testCaseData) {
        // initializing logic
        const startOfPeriod = new Date(startOfPeriodString);

        const acceptedDeviation = 0.0001;
        it(`calculateValuePerDay should return 1`, () => {
            (Period as any).now = new Date(startOfPeriod.valueOf() + daysSinceStartOfPeriod * (24 * 60 * 60 * 1000));
            const period = new Period(startOfPeriod);

            const result = period.calculateValuePerDay(daysSinceStartOfPeriod);
            // assign result a value from functionToTest
            expect(result).to.approximately(1, acceptedDeviation);

        });

        it(`calculateExtrapolateValueForPeriod should return ${daysInYear}`, () => {
            (Period as any).now = new Date(startOfPeriod.valueOf() + daysSinceStartOfPeriod * (24 * 60 * 60 * 1000));
            const period = new Period(startOfPeriod);

            const result = period.calculateExtrapolateValueForPeriod(daysSinceStartOfPeriod);
            // assign result a value from functionToTest
            expect(result).to.approximately(daysInYear, acceptedDeviation);

        });

        it(`calculateElapsedAmountInPeriod should return ${daysSinceStartOfPeriod}`, () => {
            (Period as any).now = new Date(startOfPeriod.valueOf() + daysSinceStartOfPeriod * (24 * 60 * 60 * 1000));
            const period = new Period(startOfPeriod);

            const result = period.calculateElapsedAmountInPeriod(daysInYear);
            // assign result a value from functionToTest
            expect(result).to.approximately(daysSinceStartOfPeriod, acceptedDeviation);
        });
    }
    // ... more tests => it
    (Period as any).now = null;

});

// ... more test suites => describe

describe('Period => boundaries', () => {
    useTimeZone('Europe/Berlin');
    afterEach(() => setNow(null));

    /**
     * @param start start of the period (local time)
     * @param now current date (local time)
     * @returns the period
     */
    const period = (start: Date | null, now: Date): Period => {
        setNow(now);
        return new Period(start);
    };

    it('starts the default period on the last day of the previous year', () => {
        // Day 0 of January is December 31st, so the elapsed time is never zero on New Year.
        const result = period(null, new Date(2026, 0, 1));

        expect(result.calculateValuePerDay(1)).to.be.closeTo(1, 1e-9);
        expect(result.calculateElapsedAmountInPeriod(365)).to.be.closeTo(1, 1e-9);
    });

    it('counts across a change of month', () => {
        const start = new Date(2026, 0, 31);
        const now = new Date(2026, 2, 1);

        expect(daysBetween(start, now)).to.equal(29);
        expect(period(start, now).calculateValuePerDay(29)).to.be.closeTo(1, 1e-9);
    });

    it('counts across a change of year', () => {
        const start = new Date(2025, 11, 1);
        const result = period(start, new Date(2026, 0, 15));

        // 45 days of a period of 365 days (2025-12-01 to 2026-12-01)
        expect(result.calculateExtrapolateValueForPeriod(45)).to.be.closeTo(365, 1e-9);
        expect(result.calculateElapsedAmountInPeriod(365)).to.be.closeTo(45, 1e-9);
    });

    it('uses 366 days for a period containing February 29th', () => {
        const result = period(new Date(2024, 0, 1), new Date(2024, 2, 1));

        // January (31) + February (29)
        expect(result.calculateExtrapolateValueForPeriod(60)).to.be.closeTo(366, 1e-9);
    });

    it('ends a period starting on February 29th on March 1st of the next year', () => {
        const result = period(new Date(2024, 1, 29), new Date(2024, 2, 30));

        // 30 days elapsed, the period is 366 days long (2024-02-29 to 2025-03-01)
        expect(result.calculateElapsedAmountInPeriod(366)).to.be.closeTo(30, 1e-9);
    });

    it('measures real time: the day of the switch to summer time has 23 hours', () => {
        const start = new Date(2026, 2, 29);
        const now = new Date(2026, 2, 30);

        expect(daysBetween(start, now)).to.be.closeTo(23 / 24, 1e-9);
        expect(period(start, now).calculateValuePerDay(23)).to.be.closeTo(24, 1e-9);
    });

    it('measures real time: the day of the switch to winter time has 25 hours', () => {
        const start = new Date(2026, 9, 25);
        const now = new Date(2026, 9, 26);

        expect(period(start, now).calculateValuePerDay(25)).to.be.closeTo(24, 1e-9);
    });

    it('is not affected by daylight saving time over a whole period', () => {
        const start = new Date(2026, 0, 1);
        const now = new Date(2026, 6, 1);
        const elapsedDays = daysBetween(start, now);

        // The summer time switch lies in the elapsed part, both switches lie in the period,
        // so the period is exactly 365 days long.
        expect(elapsedDays).to.be.closeTo(181 - 1 / 24, 1e-9);
        expect(period(start, now).calculateExtrapolateValueForPeriod(elapsedDays)).to.be.closeTo(365, 1e-9);
    });
});
