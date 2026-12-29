// The settings screen, and loading the rates when the page opens
// Uses the shared helpers of app.js and the exchangeService object

/*
 * Module pattern: the functions of this screen stay in their own scope, so
 * they add nothing to the global one.
 */
(function () {
    // Mistakes like an undeclared variable throw instead of passing silently
    'use strict';

    // The settings field always shows the URL that is really in use
    function showSavedUrl() {
        document.getElementById('settings-url').value =
            exchangeService.getUrl();
    }

    // The buttons are locked while the rates are loading
    function setSettingsBusy(isBusy) {
        const buttons = document.querySelectorAll('#settings-form button');
        // Both Save and Reset to Default
        buttons.forEach((button) => {
            button.disabled = isBusy;
        });
    }

    // The message stays even when the user moves to another screen
    function showLoading() {
        setSettingsBusy(true);
        app.showMessage('settings-message', 'Loading exchange rates...');
    }

    // New rates arrived, so an old warning and old amounts are replaced
    function showLoadedRates(message) {
        app.showMessage('app-message', '');
        app.showMessage('settings-message', message, 'success');
        app.refreshOpenScreen();
    }

    // The new URL is saved only after the rates were loaded from it
    async function saveSettings() {
        const url = document.getElementById('settings-url').value.trim();
        // An empty URL can not be loaded
        if (!url) {
            app.showMessage('settings-message',
                'Please enter a URL, or use Reset to Default.', 'error');
            return;
        }
        // From here the answer of the server is awaited
        showLoading();

        try {
            await exchangeService.loadRates(url);
            exchangeService.saveUrl(url);
            // The field may show the old URL if the screen was reopened
            showSavedUrl();
            showLoadedRates('Exchange rates loaded and URL saved.');
        } catch (error) {
            app.showMessage('settings-message',
                `The URL was not saved. ${error.message}`, 'error');
        } finally {
            // Unlocked after a success and after a failure
            setSettingsBusy(false);
        }
    }

    // Goes back to the rates file of the application and loads it
    async function resetSettings() {
        exchangeService.resetUrl();
        showSavedUrl();
        showLoading();

        // The URL is already restored, even if the loading fails
        try {
            await exchangeService.loadRates(exchangeService.defaultUrl);
            showLoadedRates('Default URL restored and exchange rates loaded.');
        } catch (error) {
            // The rates that were stored before are still used
            app.showMessage('settings-message',
                'Default URL restored, but the rates were not loaded, ' +
                `so the saved or default rates are used. ${error.message}`,
                'error');
        } finally {
            // Even a failed reset leaves the buttons usable
            setSettingsBusy(false);
        }
    }

    // The buttons stay locked, so an older load can not overwrite newer rates
    async function loadRatesOnStart() {
        setSettingsBusy(true);
        try {
            await exchangeService.loadRates(exchangeService.getUrl());
            // An open report or chart now uses the new rates
            app.refreshOpenScreen();
        } catch (error) {
            // The application still works, with older rates
            app.showMessage('app-message',
                'Could not load exchange rates, so stored or default ' +
                `rates are used. ${error.message}`, 'error');
        } finally {
            // Unlocked even when the server did not answer
            setSettingsBusy(false);
        }
    }

    // Connects the settings screen and starts loading the rates
    document.addEventListener('DOMContentLoaded', () => {
        showSavedUrl();
        app.onSubmit('settings-form', saveSettings);
        const resetButton = document.getElementById('settings-reset');
        resetButton.addEventListener('click', resetSettings);
        // Anything that was typed but not saved is dropped
        app.onScreenShown('screen-settings', showSavedUrl);
        loadRatesOnStart();
    });
}());
