![Logo](admin/meter-statistics.png)
# ioBroker.meter-statistics

[![NPM version](https://img.shields.io/npm/v/iobroker.meter-statistics.svg)](https://www.npmjs.com/package/iobroker.meter-statistics)
[![Downloads](https://img.shields.io/npm/dm/iobroker.meter-statistics.svg)](https://www.npmjs.com/package/iobroker.meter-statistics)
![Number of Installations](https://iobroker.live/badges/meter-statistics-installed.svg)
![Current version in stable repository](https://iobroker.live/badges/meter-statistics-stable.svg)
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](https://www.gnu.org/licenses/gpl-3.0)

[![NPM](https://nodei.co/npm/iobroker.meter-statistics.png?downloads=true)](https://nodei.co/npm/iobroker.meter-statistics/)

**Tests:** ![Test and Release](https://github.com/jb-io/ioBroker.meter-statistics/workflows/Test%20and%20Release/badge.svg)

## meter-statistics adapter for ioBroker

Calculates consumption and cost statistics for the current year from any meter reading
(electricity, gas, water, ...): consumption so far, average per day, predicted consumption for
the year, costs, paid advance payments, balance and a recommended advance payment.

## Requirements

- One or more states with a numeric meter reading (e.g. from a smart meter adapter)
- Node.js >= 22
- js-controller >= 6.0.11, admin >= 7.6.20

The adapter is a schedule adapter: it runs once a day at midnight (`0 0 * * *`), writes the
results and stops.

## Configuration

### Units

#### Unit of meter value

Unit of the meter readings, e.g. `kWh` (default) or `m³`.

#### Unit of payment

Currency, e.g. `€` (default).

### Payment

#### Payment value

Amount of a single advance payment.

#### Payment count

Number of advance payments per year, e.g. `12` for monthly payments.

#### Base price that is paid once

Base price per year. It is distributed to the meters in proportion to their consumption.

#### Payment correction offset

Amount that is added to the paid sum, e.g. a credit carried over from the last bill.

### Meters

#### Name of summary node

Name of the node with the sum of all meters, default `summary`.

#### Meter table

| Column | Description |
|---|---|
| Object ID | State with the meter reading |
| Meter alias | Name of the meter in the object tree |
| Price per unit | Price per unit of the meter value |

## States

| State | Description |
|---|---|
| `configuration.<alias>.startValue` | Meter reading at the start of the period (writable). Set automatically to the current reading on the first run. |
| `configuration.<alias>.readingDateTime` | Time of the start value reading (information only, not used in the calculation) |
| `meters.<alias>.consumptionTotal` | Consumption since the start value |
| `meters.<alias>.consumptionAverage` | Average consumption per day |
| `meters.<alias>.consumptionPredictedTotal` | Predicted consumption for the whole year |
| `meters.<alias>.costs` | Costs so far (consumption × price per unit + share of the base price) |
| `meters.<alias>.paid` | Share of the advance payments paid so far |
| `meters.<alias>.balance` | `paid - costs` |
| `meters.<alias>.recommendedPayment` | Recommended advance payment per payment interval |
| `meters.<summary>.*` | Sum of all meters (same states as above) |

## Behaviour worth knowing

- The period is the current calendar year. Paid advance payments and the base price are
  counted pro rata for the elapsed part of the year.
- Set `startValue` to the meter reading at the start of the billing year; on the first run it
  is initialized with the current reading.
- Base price and paid sum are split between the meters in proportion to their consumption.

## Changelog
<!--
    Placeholder for the next version (at the beginning of the line):
    ### **WORK IN PROGRESS**
-->

### **WORK IN PROGRESS**
* [TASK] Harmonize project structure, tooling and tests
* [TASK] Require @iobroker/adapter-core ^2.6.8 (previously merged on GitHub by Dependabot)
* [TASK] Require js-controller >= 6.0.11 and admin >= 7.6.20
* [TASK] Test on Node.js 22.x, 24.x and 26.x, publish to npm via trusted publishing and update the Dependabot configuration

### 0.1.1 (2023-03-29)
* [FEATURE] Add device icons

### 0.1.0 (2023-03-18)
* [TASK] Code refactoring
* [TASK] Add test cases

### 0.0.4 (2023-03-05)
* [BUGFIX] Fix calculation of predicted total
* [TASK] Update project

### 0.0.3 (2023-03-04)
* Add predicted consumption

### 0.0.2 (2023-03-04)
* Change Logo

### 0.0.1 (2023-03-01)
* (jb-io) initial release

## License

[Licensed under GPLv3](LICENSE) Copyright (c) 2023-2026 jb-io
