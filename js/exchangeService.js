// Fetches the exchange rates and saves them through db.js

const exchangeService = (function () {
    'use strict';

    const fetchTimeout = 10000;
    // our own rates file, deployed with the app
    const defaultUrl = 'rates.json';

    function getUrl() {
        return db.getRatesUrl() || defaultUrl;
    }

    function saveUrl(url) {
        db.saveRatesUrl(url.trim());
    }

    function resetUrl() {
        db.resetRatesUrl();
    }

    function isAllowedAddress(address) {
        return address === defaultUrl || /^https?:\/\//i.test(address);
    }

    async function fetchJson(address, signal) {
        const response = await fetch(address, {signal: signal});
        // fetch doesn't reject on 404 or 500, so check it ourselves
        if (!response.ok) {
            throw new Error(
                `The server returned an error (status ${response.status}).`);
        }
        return response.json();
    }

    // turn browser errors into messages the user can understand
    function toReadableError(error) {
        if (error.name === 'AbortError') {
            return new Error('The server took too long to answer.');
        }
        if (error.name === 'SyntaxError') {
            return new Error('The file at this URL is not valid JSON.');
        }
        if (error.name === 'TypeError') {
            return new Error('Could not reach the server. Check the ' +
                'URL, your connection and that it allows CORS.');
        }
        return error;
    }

    async function fetchWithTimeout(address) {
        // don't wait forever for a server that doesn't answer
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), fetchTimeout);
        try {
            // without await the catch below won't run
            return await fetchJson(address, controller.signal);
        } catch (error) {
            throw toReadableError(error);
        } finally {
            clearTimeout(timer);
        }
    }

    async function loadRates(url) {
        const address = url.trim();
        if (!isAllowedAddress(address)) {
            throw new Error('The URL must start with http:// or https://');
        }
        const rates = await fetchWithTimeout(address);
        if (!db.isValidRates(rates)) {
            throw new Error('Invalid rates: USD, ILS, GBP and EURO ' +
                'must be positive numbers.');
        }
        // save only after validation, so bad data won't replace good rates
        db.saveRates(rates);
        return rates;
    }

    return Object.freeze({
        defaultUrl: defaultUrl,
        getUrl: getUrl,
        saveUrl: saveUrl,
        resetUrl: resetUrl,
        loadRates: loadRates
    });
}());
