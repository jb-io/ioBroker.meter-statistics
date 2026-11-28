/**
 * This is a dummy TypeScript test file using chai and mocha
 *
 * It's automatically excluded from npm and its build output is excluded from both git and npm.
 * It is advised to test all your modules with accompanying *.test.ts-files
 */

import {expect} from 'chai';
import Calculator from '../src/calculator';
import Period from '../src/period';
import type { CalculatorConfig, MeterState } from '../src/lib/typedef';
import { setNow } from './helpers/period';

describe('calculator => calculateMeterInfos', () => {
    // initializing logic
    const summaryName = 'summary';
    const meterNameOne = 'meterOne';
    const meterNameTwo = 'meterTwo';

    (Period as any).now = new Date(`2003-01-05 00:00:00`);

    const calculator = new Calculator({
        paymentBasePrice: 365,
        paymentCorrectionOffset: 10,
        paymentCount: 365,
        paymentValue: 1,
        summaryName,
    });
    const result = calculator.calculateMeterInfos([
        {
            consumption: 50,
            currentValue: 50,
            meter: {
                pricePerUnit: 0.1,
                alias: meterNameOne,
                objectId: 'object-id',
            },
            startValue: 0,
            startValueDateTime: new Date('2003-01-01T00:00:00Z'),
        },
        {
            consumption: 50,
            currentValue: 50,
            meter: {
                pricePerUnit: 0.1,
                alias: meterNameTwo,
                objectId: 'object-id',
            },
            startValue: 0,
            startValueDateTime: new Date('2003-01-01T00:00:00Z'),
        },
    ])

    it(`should have ${summaryName} object`, () => {
        expect(result[summaryName]).to.be.an('object');
    });
    it(`should have ${meterNameOne} object`, () => {
        expect(result[meterNameOne]).to.be.an('object');
    });
    it(`should have ${meterNameTwo} object`, () => {
        expect(result[meterNameTwo]).to.be.an('object');
    });

    const meterResult = result[meterNameOne];
    it(`${meterNameOne}.consumptionTotal is 50`, () => {
        expect(meterResult.consumptionTotal).to.approximately(50, 0.001);
    });
    it(`${meterNameOne}.consumptionAverage is 10`, () => {
        expect(meterResult.consumptionAverage).to.approximately(10, 0.001);
    });
    it(`${meterNameOne}.consumptionPredictedTotal is 3650`, () => {
        expect(meterResult.consumptionPredictedTotal).to.approximately(3650, 0.001);
    });
    const meterCosts = 5 / 2 + 50 * 0.1;
    it(`${meterNameOne}.costs is ${meterCosts} (2,5 + 5)`, () => {
        expect(meterResult.costs).to.approximately(meterCosts, 0.001);
    });
    const meterPaid = (5 + 10) / 2;
    it(`${meterNameOne}.paid is ${meterPaid} (15 / 2)`, () => {
        expect(meterResult.paid).to.approximately(meterPaid, 0.001);
    });
    it(`${meterNameOne}.balance is ${meterPaid - meterCosts}`, () => {
        expect(meterResult.balance).to.approximately(meterPaid - meterCosts, 0.001);
    });
    it(`${meterNameOne}.recommendedPayment is ${meterCosts / 5}`, () => {
        expect(meterResult.recommendedPayment).to.approximately(meterCosts / 5, 0.001);
    });

    const summaryResult = result[summaryName];
    it(`${summaryName}.consumptionTotal is ${50 * 2}`, () => {
        expect(summaryResult.consumptionTotal).to.approximately(50 * 2, 0.001);
    });
    it(`${summaryName}.consumptionAverage is ${50 / 5 * 2}`, () => {
        expect(summaryResult.consumptionAverage).to.approximately(50 / 5 * 2, 0.001);
    });
    it(`${summaryName}.consumptionPredictedTotal is ${3650 * 2}`, () => {
        expect(summaryResult.consumptionPredictedTotal).to.approximately(3650 * 2, 0.001);
    });
    const summaryCosts = 5 * (365 / 365) + 50 * 2 * 0.1;
    it(`${summaryName}.costs is ${summaryCosts}`, () => {
        expect(summaryResult.costs).to.approximately(summaryCosts, 0.001);
    });
    const summaryPaid = 5 + 10;
    it(`${summaryName}.paid is ${summaryPaid}`, () => {
        expect(summaryResult.paid).to.approximately(summaryPaid, 0.001);
    });
    it(`${summaryName}.balance is ${summaryPaid - summaryCosts}`, () => {
        expect(summaryResult.balance).to.approximately(summaryPaid - summaryCosts, 0.001);
    });
    it(`${summaryName}.recommendedPayment is ${summaryCosts / 5}`, () => {
        expect(summaryResult.recommendedPayment).to.approximately(summaryCosts / 5, 0.001);
    });
    // ... more tests => it

    (Period as any).now = null;
});

// ... more test suites => describe

describe('calculator => distribution', () => {
    afterEach(() => setNow(null));

    /**
     * @param alias meter alias
     * @param consumption consumption since the start value
     * @param pricePerUnit price per unit
     * @returns the state of a meter
     */
    const meterState = (alias: string, consumption: number, pricePerUnit: number): MeterState => ({
        meter: { alias, objectId: `meter.0.${alias}`, pricePerUnit },
        startValue: 1000,
        currentValue: 1000 + consumption,
        consumption,
        startValueDateTime: null,
    });

    /**
     * @param config differing configuration values
     * @returns a calculator at day 73 of a 365 day period (one fifth)
     */
    const calculator = (config: Partial<CalculatorConfig> = {}): Calculator => {
        setNow(new Date(2025, 2, 14)); // 2024-12-31 + 73 days
        return new Calculator({
            paymentBasePrice: 0,
            paymentCorrectionOffset: 0,
            paymentCount: 12,
            paymentValue: 100,
            summaryName: 'total',
            ...config,
        });
    };

    it('shares base price and payments by consumption', () => {
        const result = calculator({ paymentBasePrice: 100 }).calculateMeterInfos([
            meterState('day', 300, 0.3),
            meterState('night', 100, 0.2),
        ]);

        // One fifth of the year: base price 20, paid 1200 / 5 = 240, split 3:1
        expect(result.day.costs).to.be.closeTo(300 * 0.3 + 15, 1e-9);
        expect(result.night.costs).to.be.closeTo(100 * 0.2 + 5, 1e-9);
        expect(result.day.paid).to.be.closeTo(180, 1e-9);
        expect(result.night.paid).to.be.closeTo(60, 1e-9);
        expect(result.total.costs).to.be.closeTo(result.day.costs + result.night.costs, 1e-9);
        expect(result.total.paid).to.be.closeTo(240, 1e-9);
        expect(result.total.balance).to.be.closeTo(240 - 130, 1e-9);
    });

    it('recommends the payment that covers the extrapolated costs', () => {
        const result = calculator().calculateMeterInfos([meterState('main', 100, 0.3)]);

        // costs 30 after one fifth of the year => 150 per year, 12 payments
        expect(result.main.recommendedPayment).to.be.closeTo(12.5, 1e-9);
    });

    it('applies the correction offset to the payments', () => {
        const result = calculator({ paymentCorrectionOffset: -40 }).calculateMeterInfos([meterState('main', 100, 0.3)]);

        expect(result.main.paid).to.be.closeTo(240 - 40, 1e-9);
    });

    it('returns an empty summary without meters', () => {
        const result = calculator().calculateMeterInfos([]);

        expect(Object.keys(result)).to.deep.equal(['total']);
        expect(Object.values(result.total).every(value => value === 0)).to.equal(true);
    });
});
