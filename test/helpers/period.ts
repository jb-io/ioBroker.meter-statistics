import Period from '../../src/period';

const DAY = 24 * 60 * 60 * 1000;

/**
 * Period caches "now" in a static field on first use. Tests set it explicitly and reset it
 * afterwards, so no test depends on the real date or on the order of the tests.
 *
 * @param now the date Period uses as "now", null to reset
 */
export function setNow(now: Date | null): void {
    (Period as unknown as { now: Date | null }).now = now;
}

/**
 * Runs the tests of a suite with a fixed time zone (the period boundaries are local dates).
 *
 * @param timeZone IANA time zone, e.g. "Europe/Berlin"
 */
export function useTimeZone(timeZone: string): void {
    let previous: string | undefined;
    before(() => {
        previous = process.env.TZ;
        process.env.TZ = timeZone;
    });
    after(() => {
        if (previous === undefined) {
            delete process.env.TZ;
        } else {
            process.env.TZ = previous;
        }
    });
}

/**
 * @param from start date
 * @param to end date
 * @returns the number of 24 hour days between both dates
 */
export const daysBetween = (from: Date, to: Date): number => (to.valueOf() - from.valueOf()) / DAY;
