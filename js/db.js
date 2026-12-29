// Costs database on top of LocalStorage
// Loaded with a regular <script> tag, adds the global object db

/*
 * Module pattern: the outer function runs once and returns only the public
 * functions, so the keys and the helper functions inside stay private.
 */
window.db = (function () {
    // Strict mode: a method that is called without its object throws
    'use strict';

    // The currencies the application supports
    const currencies = Object.freeze(['USD', 'ILS', 'GBP', 'EURO']);
    // LocalStorage keys of the exchange rates and of their URL
    const ratesKey = 'exchangeRates';
    const ratesUrlKey = 'exchangeRatesUrl';
    // A database with one of these names would overwrite the rates
    const reservedNames = [ratesKey, ratesUrlKey];
    // Used as long as no valid rates were fetched
    const defaultRates = {USD: 1, GBP: 0.6, EURO: 0.7, ILS: 3.4};

    // Sums and rates must be real numbers above zero
    function isPositiveNumber(sumOrRate) {
        return Number.isFinite(sumOrRate) && sumOrRate > 0;
    }

    // Names, categories and descriptions can not be empty
    function isNonEmptyText(text) {
        return typeof text === 'string' && text.trim() !== '';
    }

    // Stops early on a currency we have no rate for
    function checkCurrency(currency) {
        if (!currencies.includes(currency)) {
            throw new Error(`Unknown currency: ${currency}`);
        }
    }

    // Throws an error that explains what is wrong with the cost item
    function checkCost(cost) {
        if (!cost || typeof cost !== 'object') {
            throw new Error('Cost details are missing');
        }
        // A sum given as text, like '5', is rejected on purpose
        if (!isPositiveNumber(cost.sum)) {
            throw new Error('Sum must be a positive number');
        }
        checkCurrency(cost.currency);
        // Category and description are free text
        if (!isNonEmptyText(cost.category)) {
            throw new Error('Category is missing');
        }
        // Spaces alone do not count as text
        if (!isNonEmptyText(cost.description)) {
            throw new Error('Description is missing');
        }
    }

    // A stored cost also has the date on which it was added
    function checkStoredCost(cost) {
        checkCost(cost);
        const date = cost.date;
        // A missing date throws here as well
        if (![date.day, date.month, date.year].every(Number.isInteger)) {
            throw new Error('Bad date');
        }
    }

    // Valid rates have a positive number for each of the four currencies
    function isValidRates(rates) {
        if (!rates || typeof rates !== 'object') {
            return false;
        }
        // Other currencies in the object are ignored
        return currencies.every(
            (currency) => isPositiveNumber(rates[currency]));
    }

    // The saved rates, or the defaults when nothing usable was saved
    function getRates() {
        try {
            // Nothing saved yet gives null, which is not valid
            const rates = JSON.parse(localStorage.getItem(ratesKey));
            if (isValidRates(rates)) {
                return rates;
            }
        } catch (error) {
            // Damaged JSON, we fall back to the defaults
        }
        // A copy, so the defaults can not be changed from outside
        return Object.assign({}, defaultRates);
    }

    // Stores rates that were already checked with isValidRates
    function saveRates(rates) {
        localStorage.setItem(ratesKey, JSON.stringify(rates));
    }

    // The URL the user chose in the settings, or null
    function getRatesUrl() {
        return localStorage.getItem(ratesUrlKey);
    }

    // The chosen URL is used again on the next visit
    function saveRatesUrl(url) {
        localStorage.setItem(ratesUrlKey, url);
    }

    // Without a saved URL the application uses its own rates file
    function resetRatesUrl() {
        localStorage.removeItem(ratesUrlKey);
    }

    // Currency conversion

    /*
     * Conversion algorithm: all rates are relative to USD, so dividing by the
     * source rate gives USD, and multiplying gives the target currency.
     */
    function convert(sum, fromCurrency, toCurrency, rates = getRates()) {
        // Text like '5' would be turned into a number without any notice
        if (!Number.isFinite(sum)) {
            throw new Error('Sum must be a number');
        }
        // Rates passed by a caller are checked like the loaded ones
        if (!isValidRates(rates)) {
            throw new Error('Invalid exchange rates');
        }
        // Rejects currencies we have no rate for
        checkCurrency(fromCurrency);
        checkCurrency(toCurrency);
        // When the caller passes the rates, only the input decides the result
        return sum * rates[toCurrency] / rates[fromCurrency];
    }

    // Throws instead of returning [], so damaged data is never overwritten
    function readCosts(databaseName) {
        const storedText = localStorage.getItem(databaseName);
        // Nothing was saved under this name yet
        if (storedText === null) {
            return [];
        }
        try {
            const costs = JSON.parse(storedText);
            // Anything that is not a list of valid costs is rejected
            if (!Array.isArray(costs)) {
                throw new Error('Not a list');
            }
            costs.forEach(checkStoredCost);
            return costs;
        } catch (error) {
            // One message for every kind of damage
            throw new Error(`The data of "${databaseName}" is damaged`);
        }
    }

    // A missing year or month means the current one
    function toPeriodNumber(requested, currentNumber, max, fieldName) {
        if (requested === undefined || requested === null) {
            return currentNumber;
        }
        // Numeric strings are accepted too, form fields give strings
        const periodNumber = Number(requested);
        // Only whole numbers from 1 to max are valid
        if (!Number.isInteger(periodNumber) || periodNumber < 1 ||
            periodNumber > max) {
            throw new Error(`Invalid ${fieldName}: ${requested}`);
        }
        // A number from here on, even when a string was passed
        return periodNumber;
    }

    // Today's date in the shape that is stored with every cost
    function getToday() {
        const now = new Date();
        return {
            day: now.getDate(),
            // getMonth starts at 0, so January is turned into 1
            month: now.getMonth() + 1,
            year: now.getFullYear()
        };
    }

    // All the sums converted to one currency and added up
    function sumInCurrency(costs, currency, rates) {
        // reduce carries the running total from one cost to the next
        return costs.reduce((total, cost) =>
            total + convert(cost.sum, cost.currency, currency, rates), 0);
    }

    // A cost as it appears in a report, with only the day of its date
    function toReportItem(cost) {
        return {
            sum: cost.sum,
            currency: cost.currency,
            category: cost.category,
            description: cost.description,
            // The month and the year are already in the report itself
            date: {day: cost.date.day}
        };
    }

    // The database object

    /*
     * Constructor function of a database object. Its methods are defined on
     * the prototype, so all the database objects share the same functions.
     */
    function CostsDatabase(databaseName) {
        // The methods read and write the costs saved under this name
        this.databaseName = databaseName;
    }

    // Saves a new cost with today's date and returns it without the date
    CostsDatabase.prototype.addCost = function (cost) {
        checkCost(cost);
        // Only these four properties are taken from the argument
        const newCost = {
            sum: cost.sum,
            currency: cost.currency,
            category: cost.category,
            description: cost.description
        };
        // The new cost joins the list that is already stored
        const costs = readCosts(this.databaseName);
        costs.push(Object.assign({date: getToday()}, newCost));
        localStorage.setItem(this.databaseName, JSON.stringify(costs));
        // The date is stored but not returned
        return newCost;
    };

    // The monthly report

    /*
     * Report algorithm: keep the costs of the requested month, add them up in
     * the requested currency and round only that total.
     */
    CostsDatabase.prototype.getReport = function (currency, year, month) {
        // An unknown currency is rejected before anything is read
        checkCurrency(currency);
        const now = new Date();
        // Without a year and a month the report is of the current month
        const reportYear =
            toPeriodNumber(year, now.getFullYear(), 9999, 'year');
        const reportMonth =
            toPeriodNumber(month, now.getMonth() + 1, 12, 'month');
        // Costs of other months are left out
        const monthCosts = readCosts(this.databaseName).filter((cost) =>
            cost.date.year === reportYear && cost.date.month === reportMonth);
        // The rates are read once and used for every cost of the report
        const total = sumInCurrency(monthCosts, currency, getRates());

        // Every item keeps its original sum and currency
        return {
            year: reportYear,
            month: reportMonth,
            costs: monthCosts.map(toReportItem),
            // Rounding avoids results like 0.30000000000000004
            total: {currency: currency, sum: Math.round(total * 100) / 100}
        };
    };

    // LocalStorage has no versions, so databaseVersion is accepted but unused
    function openCostsDB(databaseName, databaseVersion) {
        // An empty or reserved name would mix costs with other data
        if (!isNonEmptyText(databaseName) ||
            reservedNames.includes(databaseName)) {
            throw new Error('Invalid database name');
        }
        // The costs themselves are read only when they are needed
        return new CostsDatabase(databaseName);
    }

    // Only these are reachable from outside the library
    return Object.freeze({
        currencies: currencies,
        isValidRates: isValidRates,
        getRates: getRates,
        saveRates: saveRates,
        // All the access to LocalStorage is in this file
        getRatesUrl: getRatesUrl,
        saveRatesUrl: saveRatesUrl,
        resetRatesUrl: resetRatesUrl,
        convert: convert,
        // The entry point of the library
        openCostsDB: openCostsDB
    });
}());
