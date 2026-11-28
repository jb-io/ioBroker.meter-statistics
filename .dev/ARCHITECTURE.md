# Architecture – ioBroker.meter-statistics

## Overview

Schedule adapter (`common.mode: schedule`, `0 0 * * *`): one run per day, no persistent
process, no device.

## Source layout

| Path | Purpose |
|---|---|
| `src/main.ts` | adapter class: object creation, reading meter/start values, writing results, stop |
| `src/calculator.ts` | `calculateMeterInfos(meterStates)` → results per meter and summary |
| `src/period.ts` | period factors for the current calendar year |
| `src/round.ts` | `Round.consumption`, `Round.costs`, `Round.precise` |
| `src/lib/typedef.ts` | `MeterDefinition`, `MeterState`, `MeterInfo`, `CalculatorConfig` |
| `admin/jsonConfig.json` | units, payment settings, meter table |

## Data flow

1. `assertObjectsExist()`: per meter `configuration.<alias>` (device, `startValue`,
   `readingDateTime`) and `meters.<alias>.*`; for the summary only `meters.<summary>.*`.
2. `getMeterStates()`: current value from the foreign state (must be a number, otherwise an
   error), `startValue` – initialized with the current value and timestamp on the first run.
   `consumption = currentValue - startValue`.
3. `Calculator`:
   - `consumptionTotal = consumption`, `consumptionAverage = consumption × perDayFactor`,
     `consumptionPredictedTotal = consumption × extrapolatePerPeriodFactor`.
   - `factor = consumptionTotal / Σ consumptionTotal`.
   - `costs = consumption × pricePerUnit + basePrice_elapsed × factor`.
   - `paid = (paymentCorrectionOffset + paymentValue × paymentCount × elapsedShare) × factor`.
   - `balance = paid - costs`, `recommendedPayment = costs extrapolated to the year / paymentCount`.
   - Summary = sum over all meters.
4. `writeMeterInfos()` writes rounded values (currently with `ack: false`), `end()` waits for
   all writes and calls `stop()`.

## Period

`Period` uses the calendar year: start = `new Date(year, 0, 0)` (00:00 on 31 December of the
previous year, local time), end = start + 1 year. "Now" is cached in a static field for the
whole run (tests set it explicitly). `readingDateTime` is not used yet (`TODO` in the
calculator).

## Decisions and constraints

- The adapter runs and stops; there are no timers to clean up.
- Runtime dependency `@iobroker/adapter-core` is 2.x.
