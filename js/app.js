// Shared helpers for the screens and the navigation between them

const app = (function () {
    'use strict';

    const databaseName = 'costsdb';
    const monthNames = Object.freeze(['January', 'February', 'March', 'April',
        'May', 'June', 'July', 'August', 'September', 'October', 'November',
        'December']);
    const yearsBack = 5;

    function openDatabase() {
        return db.openCostsDB(databaseName, 1);
    }

    function showMessage(elementId, text, type) {
        const element = document.getElementById(elementId);
        // textContent so user input is never parsed as HTML
        element.textContent = text;
        element.className = type ? `message ${type}` : 'message';
    }

    function readNumber(selectId) {
        return Number(document.getElementById(selectId).value);
    }

    function fillCurrencySelect(selectId) {
        const select = document.getElementById(selectId);
        db.currencies.forEach((currency) => {
            select.add(new Option(currency, currency));
        });
    }

    function fillMonthSelect(selectId) {
        const select = document.getElementById(selectId);
        monthNames.forEach((name, index) => {
            select.add(new Option(name, String(index + 1)));
        });
        select.value = String(new Date().getMonth() + 1);
    }

    function fillYearSelect(selectId) {
        const select = document.getElementById(selectId);
        const currentYear = new Date().getFullYear();
        for (let year = currentYear; year >= currentYear - yearsBack; year--) {
            select.add(new Option(String(year), String(year)));
        }
    }

    // in case the page stays open over New Year
    function addMissingYear(selectId) {
        const select = document.getElementById(selectId);
        const currentYear = new Date().getFullYear();
        if (Number(select.options[0].value) < currentYear) {
            const label = String(currentYear);
            select.add(new Option(label, label), 0);
        }
    }

    function toggleActive(selector, isCurrent) {
        document.querySelectorAll(selector).forEach((element) => {
            element.classList.toggle('active', isCurrent(element));
        });
    }

    // every screen listens to 'screenshown' and reloads its data
    function showScreen(screenId) {
        toggleActive('.screen', (screen) => screen.id === screenId);
        toggleActive('.nav-button',
            (button) => button.dataset.screen === screenId);
        const shownEvent = new CustomEvent('screenshown', {detail: screenId});
        document.dispatchEvent(shownEvent);
    }

    function onScreenShown(screenId, callback) {
        document.addEventListener('screenshown', (event) => {
            if (event.detail === screenId) {
                callback();
            }
        });
    }

    // redraw with the new rates (settings has nothing to redraw)
    function refreshOpenScreen() {
        const screenId = document.querySelector('.screen.active').id;
        if (screenId !== 'screen-settings') {
            showScreen(screenId);
        }
    }

    function onSubmit(formId, handleSubmit) {
        document.getElementById(formId).addEventListener('submit', (event) => {
            event.preventDefault();
            handleSubmit();
        });
    }

    // remove old success/error messages, but keep 'Loading...'
    function clearScreenMessages() {
        const selector = '.screen.active .success, .screen.active .error';
        document.querySelectorAll(selector).forEach((element) => {
            showMessage(element.id, '');
        });
    }

    function initNavigation() {
        document.querySelectorAll('.nav-button').forEach((button) => {
            button.addEventListener('click', () => {
                clearScreenMessages();
                ['report-year', 'pie-year', 'bar-year']
                    .forEach(addMissingYear);
                showScreen(button.dataset.screen);
            });
        });
    }

    document.addEventListener('DOMContentLoaded', initNavigation);

    return Object.freeze({
        monthNames: monthNames,
        openDatabase: openDatabase,
        showMessage: showMessage,
        readNumber: readNumber,
        fillCurrencySelect: fillCurrencySelect,
        fillMonthSelect: fillMonthSelect,
        fillYearSelect: fillYearSelect,
        onScreenShown: onScreenShown,
        refreshOpenScreen: refreshOpenScreen,
        onSubmit: onSubmit
    });
}());
