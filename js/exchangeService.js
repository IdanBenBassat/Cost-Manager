// Loads the exchange rates from a server and saves them through db.js

/*
 * Module pattern: the other files see only the frozen exchangeService object,
 * the timeout and the helper functions stay private.
 */
const exchangeService = (function () {
    // Mistakes like an undeclared variable throw instead of passing silently
    'use strict';

    // A server that did not answer after 10 seconds is given up on
    const fetchTimeout = 10000;
    // The rates file that is published together with the application
    const defaultUrl = 'rates.json';

    // The URL chosen in the settings, or the default file
    function getUrl() {
        return db.getRatesUrl() || defaultUrl;
    }

    // Kept in LocalStorage through db.js
    function saveUrl(url) {
        db.saveRatesUrl(url.trim());
    }

    // The next load uses the default file again
    function resetUrl() {
        db.resetRatesUrl();
    }

    // The default file is the only relative address we accept
    function isAllowedAddress(address) {
        return address === defaultUrl || /^https?:\/\//i.test(address);
    }

    // The reply of the server, parsed from JSON
    async function fetchJson(address, signal) {
        const response = await fetch(address, {signal: signal});
        // fetch rejects on network errors only, so the status is checked here
        if (!response.ok) {
            throw new Error(
                `The server returned an error (status ${response.status}).`);
        }
        // Fails when the body is not JSON
        return response.json();
    }

    // Turns the browser errors into messages the user understands
    function toReadableError(error) {
        if (error.name === 'AbortError') {
            return new Error('The server took too long to answer.');
        }
        // The reply arrived, but it is not JSON
        if (error.name === 'SyntaxError') {
            return new Error('The file at this URL is not valid JSON.');
        }
        // fetch reports network and CORS failures as TypeError
        if (error.name === 'TypeError') {
            return new Error('Could not reach the server. Check the ' +
                'URL, your connection and that it allows CORS.');
        }
        // Our own errors already have a clear message
        return error;
    }

    // The same as fetchJson, but it gives up after the time limit
    async function fetchWithTimeout(address) {
        // Without a timeout, a server that never answers blocks the settings
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), fetchTimeout);
        try {
            // await keeps a failure inside this try block
            return await fetchJson(address, controller.signal);
        } catch (error) {
            // Every failure leaves here with a readable message
            throw toReadableError(error);
        } finally {
            clearTimeout(timer);
        }
    }

    // Loading the rates

    /*
     * Algorithm: check the address, fetch with a time limit, validate the
     * rates and only then replace the stored ones.
     */
    async function loadRates(url) {
        // Spaces around a pasted URL are ignored
        const address = url.trim();
        // In an async function this rejects the returned promise
        if (!isAllowedAddress(address)) {
            throw new Error('The URL must start with http:// or https://');
        }
        const rates = await fetchWithTimeout(address);
        // The stored rates stay as they were when the new ones are bad
        if (!db.isValidRates(rates)) {
            throw new Error('Invalid rates: USD, ILS, GBP and EURO ' +
                'must be positive numbers.');
        }
        // From now on db.convert works with the new rates
        db.saveRates(rates);
        return rates;
    }

    // The functions the other files use
    return Object.freeze({
        defaultUrl: defaultUrl,
        getUrl: getUrl,
        saveUrl: saveUrl,
        resetUrl: resetUrl,
        // loadRates returns a Promise with the rates
        loadRates: loadRates
    });
}());
