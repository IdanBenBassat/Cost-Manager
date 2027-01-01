// Small costs database on top of localStorage
// Loading it with a <script> tag adds the global db object

window.db = (function () {
    'use strict';

    const currencies = Object.freeze(['USD', 'ILS', 'GBP', 'EURO']);
    const ratesKey = 'exchangeRates';
    const ratesUrlKey = 'exchangeRatesUrl';
    // these keys hold the rates, so a database can't use them
    const reservedNames = [ratesKey, ratesUrlKey];
    // used until we manage to fetch real rates
    const defaultRates = {USD: 1, GBP: 0.6, EURO: 0.7, ILS: 3.4};

    function isPositiveNumber(sumOrRate) {
        return Number.isFinite(sumOrRate) && sumOrRate > 0;
    }

    function isNonEmptyText(text) {
        return typeof text === 'string' && text.trim() !== '';
    }

    function checkCurrency(currency) {
        if (!currencies.includes(currency)) {
            throw new Error(`Unknown currency: ${currency}`);
        }
    }

    function checkCost(cost) {
        if (!cost || typeof cost !== 'object') {
            throw new Error('Cost details are missing');
        }
        if (!isPositiveNumber(cost.sum)) {
            throw new Error('Sum must be a positive number');
        }
        checkCurrency(cost.currency);
        if (!isNonEmptyText(cost.category)) {
            throw new Error('Category is missing');
        }
        if (!isNonEmptyText(cost.description)) {
            throw new Error('Description is missing');
        }
    }

    // stored items also need a date
    function checkStoredCost(cost) {
        checkCost(cost);
        const date = cost.date;
        if (![date.day, date.month, date.year].every(Number.isInteger)) {
            throw new Error('Bad date');
        }
    }

    function isValidRates(rates) {
        if (!rates || typeof rates !== 'object') {
            return false;
        }
        return currencies.every(
            (currency) => isPositiveNumber(rates[currency]));
    }

    function getRates() {
        try {
            const rates = JSON.parse(localStorage.getItem(ratesKey));
            if (isValidRates(rates)) {
                return rates;
            }
        } catch (error) {
            // broken JSON in storage, just use the defaults
        }
        // return a copy so nobody changes the defaults
        return Object.assign({}, defaultRates);
    }

    function saveRates(rates) {
        localStorage.setItem(ratesKey, JSON.stringify(rates));
    }

    function getRatesUrl() {
        return localStorage.getItem(ratesUrlKey);
    }

    function saveRatesUrl(url) {
        localStorage.setItem(ratesUrlKey, url);
    }

    function resetRatesUrl() {
        localStorage.removeItem(ratesUrlKey);
    }

    // all rates are relative to USD: divide to get USD, then multiply
    function convert(sum, fromCurrency, toCurrency, rates = getRates()) {
        if (!Number.isFinite(sum)) {
            throw new Error('Sum must be a number');
        }
        if (!isValidRates(rates)) {
            throw new Error('Invalid exchange rates');
        }
        checkCurrency(fromCurrency);
        checkCurrency(toCurrency);
        return sum * rates[toCurrency] / rates[fromCurrency];
    }

    // don't return [] on bad data, the next save would erase the old costs
    function readCosts(databaseName) {
        const storedText = localStorage.getItem(databaseName);
        if (storedText === null) {
            return [];
        }
        try {
            const costs = JSON.parse(storedText);
            if (!Array.isArray(costs)) {
                throw new Error('Not a list');
            }
            costs.forEach(checkStoredCost);
            return costs;
        } catch (error) {
            throw new Error(`The data of "${databaseName}" is damaged`);
        }
    }

    // missing year/month means the current one, strings like '9' are fine
    function toPeriodNumber(requested, currentNumber, max, fieldName) {
        if (requested === undefined || requested === null) {
            return currentNumber;
        }
        const periodNumber = Number(requested);
        if (!Number.isInteger(periodNumber) || periodNumber < 1 ||
            periodNumber > max) {
            throw new Error(`Invalid ${fieldName}: ${requested}`);
        }
        return periodNumber;
    }

    function getToday() {
        const now = new Date();
        return {
            day: now.getDate(),
            // getMonth() starts from 0
            month: now.getMonth() + 1,
            year: now.getFullYear()
        };
    }

    function sumInCurrency(costs, currency, rates) {
        return costs.reduce((total, cost) =>
            total + convert(cost.sum, cost.currency, currency, rates), 0);
    }

    function toReportItem(cost) {
        return {
            sum: cost.sum,
            currency: cost.currency,
            category: cost.category,
            description: cost.description,
            // month and year already appear on the report itself
            date: {day: cost.date.day}
        };
    }

    function CostsDatabase(databaseName) {
        this.databaseName = databaseName;
    }

    CostsDatabase.prototype.addCost = function (cost) {
        checkCost(cost);
        const newCost = {
            sum: cost.sum,
            currency: cost.currency,
            category: cost.category,
            description: cost.description
        };
        const costs = readCosts(this.databaseName);
        costs.push(Object.assign({date: getToday()}, newCost));
        localStorage.setItem(this.databaseName, JSON.stringify(costs));
        return newCost;
    };

    // items keep their original currency, only the total is converted
    CostsDatabase.prototype.getReport = function (currency, year, month) {
        checkCurrency(currency);
        const now = new Date();
        const reportYear =
            toPeriodNumber(year, now.getFullYear(), 9999, 'year');
        const reportMonth =
            toPeriodNumber(month, now.getMonth() + 1, 12, 'month');
        const monthCosts = readCosts(this.databaseName).filter((cost) =>
            cost.date.year === reportYear && cost.date.month === reportMonth);
        const total = sumInCurrency(monthCosts, currency, getRates());

        return {
            year: reportYear,
            month: reportMonth,
            costs: monthCosts.map(toReportItem),
            // round once at the end to avoid 0.30000000000000004
            total: {currency: currency, sum: Math.round(total * 100) / 100}
        };
    };

    // localStorage has no versions, databaseVersion is only part of the API
    function openCostsDB(databaseName, databaseVersion) {
        if (!isNonEmptyText(databaseName) ||
            reservedNames.includes(databaseName)) {
            throw new Error('Invalid database name');
        }
        return new CostsDatabase(databaseName);
    }

    return Object.freeze({
        currencies: currencies,
        isValidRates: isValidRates,
        getRates: getRates,
        saveRates: saveRates,
        getRatesUrl: getRatesUrl,
        saveRatesUrl: saveRatesUrl,
        resetRatesUrl: resetRatesUrl,
        convert: convert,
        openCostsDB: openCostsDB
    });
}());
