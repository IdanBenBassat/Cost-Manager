// Shared helpers of the screens and the navigation between them

/*
 * Module pattern: the screen files get one frozen object, named app, instead
 * of many global functions and variables.
 */
const app = (function () {
    // Mistakes like an undeclared variable throw instead of passing silently
    'use strict';

    // All the screens work with the same database
    const databaseName = 'costsdb';
    // For the month lists, the titles and the bar chart
    const monthNames = Object.freeze(['January', 'February', 'March', 'April',
        'May', 'June', 'July', 'August', 'September', 'October', 'November',
        'December']);
    // How many years before the current one can be chosen
    const yearsBack = 5;

    // The database of the application
    function openDatabase() {
        return db.openCostsDB(databaseName, 1);
    }

    // type is 'success', 'error', or missing for a plain message
    function showMessage(elementId, text, type) {
        const element = document.getElementById(elementId);
        // textContent, so text typed by the user is never read as HTML
        element.textContent = text;
        element.className = type ? `message ${type}` : 'message';
    }

    // The value of a select element as a number
    function readNumber(selectId) {
        // Select values are strings, and the reports need numbers
        return Number(document.getElementById(selectId).value);
    }

    // The four currencies, in the order db.js lists them
    function fillCurrencySelect(selectId) {
        const select = document.getElementById(selectId);
        // The currency code is both the value and the text of an option
        db.currencies.forEach((currency) => {
            select.add(new Option(currency, currency));
        });
    }

    // The values are 1-12, and the current month is selected
    function fillMonthSelect(selectId) {
        const select = document.getElementById(selectId);
        monthNames.forEach((name, index) => {
            select.add(new Option(name, String(index + 1)));
        });
        // The value of a select element is a string
        select.value = String(new Date().getMonth() + 1);
    }

    // The current year and the years before it
    function fillYearSelect(selectId) {
        const select = document.getElementById(selectId);
        const currentYear = new Date().getFullYear();
        // Counting down puts the newest year at the top
        for (let year = currentYear; year >= currentYear - yearsBack; year--) {
            select.add(new Option(String(year), String(year)));
        }
    }

    // A page left open over New Year still needs the new year in the list
    function addMissingYear(selectId) {
        const select = document.getElementById(selectId);
        const currentYear = new Date().getFullYear();
        if (Number(select.options[0].value) < currentYear) {
            // Index 0 puts it above the older years
            const label = String(currentYear);
            select.add(new Option(label, label), 0);
        }
    }

    // Only the elements that pass the check get the class 'active'
    function toggleActive(selector, isCurrent) {
        document.querySelectorAll(selector).forEach((element) => {
            element.classList.toggle('active', isCurrent(element));
        });
    }

    // Moving between the screens

    /*
     * Observer pattern: after switching the screen, this function announces
     * it, and every screen file listens and refreshes its own data.
     */
    function showScreen(screenId) {
        // The chosen screen stays visible and its button is marked
        toggleActive('.screen', (screen) => screen.id === screenId);
        toggleActive('.nav-button',
            (button) => button.dataset.screen === screenId);
        // The id of the screen travels in event.detail
        const shownEvent = new CustomEvent('screenshown', {detail: screenId});
        document.dispatchEvent(shownEvent);
    }

    // Runs the callback every time the given screen is opened
    function onScreenShown(screenId, callback) {
        document.addEventListener('screenshown', (event) => {
            // event.detail is the id of the screen that was opened
            if (event.detail === screenId) {
                callback();
            }
        });
    }

    // Draws an open report or chart again, with the rates that just loaded
    function refreshOpenScreen() {
        const screenId = document.querySelector('.screen.active').id;
        // The settings screen shows no amounts, so it is left as it is
        if (screenId !== 'screen-settings') {
            showScreen(screenId);
        }
    }

    // Submitting a form runs the handler instead of reloading the page
    function onSubmit(formId, handleSubmit) {
        document.getElementById(formId).addEventListener('submit', (event) => {
            // The default action would send the form and reload
            event.preventDefault();
            handleSubmit();
        });
    }

    // Old results are removed when a screen is left, 'Loading' messages stay
    function clearScreenMessages() {
        const selector = '.screen.active .success, .screen.active .error';
        // An empty text also hides the message box
        document.querySelectorAll(selector).forEach((element) => {
            showMessage(element.id, '');
        });
    }

    // Each navigation button holds the id of its screen
    function initNavigation() {
        document.querySelectorAll('.nav-button').forEach((button) => {
            button.addEventListener('click', () => {
                clearScreenMessages();
                // Only the screens with a year list need this check
                ['report-year', 'pie-year', 'bar-year']
                    .forEach(addMissingYear);
                // The year lists are ready before the screen reads them
                showScreen(button.dataset.screen);
            });
        });
    }

    // The navigation works as soon as the page elements exist
    document.addEventListener('DOMContentLoaded', initNavigation);

    // What the screen files are allowed to use
    return Object.freeze({
        monthNames: monthNames,
        openDatabase: openDatabase,
        showMessage: showMessage,
        readNumber: readNumber,
        // Filling the drop-down lists of the forms
        fillCurrencySelect: fillCurrencySelect,
        fillMonthSelect: fillMonthSelect,
        fillYearSelect: fillYearSelect,
        // Reacting to screen changes and form submits
        onScreenShown: onScreenShown,
        refreshOpenScreen: refreshOpenScreen,
        onSubmit: onSubmit
    });
}());
