import { expect } from 'chai';
import { createMockEnvironment, loadAdapter, object, runReady, runUnload, stateValue, type MockEnvironment } from './helpers/mockAdapter';
import { setNow } from './helpers/period';

const METER = 'smartmeter.0.consumption';

/**
 * @param overrides differing configuration values
 * @returns a usable instance configuration with one meter
 */
const buildConfig = (overrides: Partial<ioBroker.AdapterConfig> = {}): ioBroker.AdapterConfig => ({
    meterUnit: 'kWh',
    paymentUnit: '€',
    paymentValue: 100,
    paymentCount: 12,
    paymentCorrectionOffset: 0,
    paymentBasePrice: 0,
    summaryName: 'summary',
    meters: [{ objectId: METER, alias: 'household', pricePerUnit: 0.3 }],
    ...overrides,
});

/**
 * @param config instance configuration
 * @param seed prepares the mock database before the adapter starts
 * @returns the mock environment with the adapter loaded
 */
function setup(config: ioBroker.AdapterConfig, seed?: (database: any) => void): MockEnvironment {
    const env = createMockEnvironment('meter-statistics', config);
    seed?.(env.database);
    loadAdapter(env);
    return env;
}

/**
 * Meter reading 1032 kWh and a start value of 1000 kWh from an earlier run.
 *
 * @param database mock database
 */
const knownMeter = (database: any): void => {
    database.publishState(METER, { val: 1032, ack: true });
    database.publishState('meter-statistics.0.configuration.household.startValue', { val: 1000, ack: true });
    database.publishState('meter-statistics.0.configuration.household.readingDateTime', {
        val: '2025-12-31T00:00:00.000Z',
        ack: true,
    });
};

/**
 * @param env environment
 * @returns resolves once the adapter called stop()
 */
const stopped = async (env: MockEnvironment): Promise<void> => {
    for (let i = 0; i < 50 && !env.adapter.stop.called; i++) {
        await new Promise(resolve => setImmediate(resolve));
    }
    expect(env.adapter.stop.called, 'stop').to.equal(true);
};

describe('main (wiring)', () => {
    // 2026-02-01: 32 days after the start of the default period (2025-12-31), no DST switch.
    beforeEach(() => setNow(new Date(2026, 1, 1)));
    afterEach(() => setNow(null));

    describe('objects', () => {
        it('creates configuration and result states per meter', async () => {
            const env = setup(buildConfig(), knownMeter);

            await runReady(env.adapter);

            expect(object(env, 'configuration.household').common.icon).to.equal('/icons/device-icon.svg');
            expect(object(env, 'configuration.household.startValue').common).to.include({ unit: 'kWh', write: true });
            expect(object(env, 'configuration.household.readingDateTime').common.type).to.equal('string');
            for (const state of ['consumptionAverage', 'consumptionTotal', 'consumptionPredictedTotal']) {
                expect(object(env, `meters.household.${state}`).common, state).to.include({ unit: 'kWh', write: false });
            }
            for (const state of ['costs', 'paid', 'balance', 'recommendedPayment']) {
                expect(object(env, `meters.household.${state}`).common, state).to.include({ unit: '€', write: false });
            }
        });

        it('creates the summary without start value', async () => {
            const env = setup(buildConfig(), knownMeter);

            await runReady(env.adapter);

            expect(object(env, 'configuration.summary').common.icon).to.equal('/icons/summary-icon.svg');
            expect(object(env, 'configuration.summary.startValue')).to.equal(undefined);
            expect(object(env, 'meters.summary.costs')).to.have.property('type', 'state');
        });
    });

    describe('run', () => {
        it('writes the rounded statistics of the meter and of the summary', async () => {
            const env = setup(buildConfig(), knownMeter);

            await runReady(env.adapter);
            await stopped(env);

            for (const name of ['household', 'summary']) {
                expect(stateValue(env, `meters.${name}.consumptionTotal`), name).to.equal(32);
                expect(stateValue(env, `meters.${name}.consumptionAverage`), name).to.equal(1);
                expect(stateValue(env, `meters.${name}.consumptionPredictedTotal`), name).to.equal(365);
                expect(stateValue(env, `meters.${name}.costs`), name).to.equal(9.6);
                // 1200 € per year, 32 of 365 days
                expect(stateValue(env, `meters.${name}.paid`), name).to.equal(105.21);
                expect(stateValue(env, `meters.${name}.balance`), name).to.equal(95.61);
                expect(stateValue(env, `meters.${name}.recommendedPayment`), name).to.be.closeTo(9.13, 0.011);
            }
        });

        it('stops itself after writing, as a schedule adapter', async () => {
            const env = setup(buildConfig(), knownMeter);

            await runReady(env.adapter);
            await stopped(env);

            expect(env.adapter.setStateAsync.calledBefore(env.adapter.stop)).to.equal(true);
        });

        it('does not stop once the adapter is being unloaded', async () => {
            const env = setup(buildConfig(), knownMeter);
            await runUnload(env.adapter);

            await runReady(env.adapter);
            await new Promise(resolve => setImmediate(resolve));

            expect(env.adapter.stop.called).to.equal(false);
        });
    });

    describe('first run of a meter', () => {
        it('takes the current reading as start value and stores the time of the reading', async () => {
            const readingTime = new Date('2026-01-20T08:15:42.123Z').valueOf();
            const env = setup(buildConfig(), database => {
                database.publishState(METER, { val: 1032, ack: true, ts: readingTime });
            });

            await runReady(env.adapter);

            expect(env.database.getState('meter-statistics.0.configuration.household.startValue')).to.include({
                val: 1032,
                ack: true,
            });
            // rounded to seconds
            expect(stateValue(env, 'configuration.household.readingDateTime')).to.equal('2026-01-20T08:15:42.000Z');
            expect(stateValue(env, 'meters.household.consumptionTotal')).to.equal(0);
        });
    });

    describe('errors', () => {
        it('fails with a clear message if the meter has no numeric value', async () => {
            const env = setup(buildConfig(), database => {
                database.publishState(METER, { val: 'n/a', ack: true });
            });

            await expect(env.adapter.readyHandler()).to.be.rejectedWith(
                `Could not read meter "household" with id: ${METER}`,
            );
        });

        it('fails with a clear message if the meter does not exist', async () => {
            const env = setup(buildConfig());

            await expect(env.adapter.readyHandler()).to.be.rejectedWith('Could not read meter "household"');
        });
    });
});
