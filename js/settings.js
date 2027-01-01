// Settings screen, and loading the rates on page load

(function () {
    'use strict';

    function showSavedUrl() {
        document.getElementById('settings-url').value =
            exchangeService.getUrl();
    }

    // lock both buttons while loading
    function setSettingsBusy(isBusy) {
        const buttons = document.querySelectorAll('#settings-form button');
        buttons.forEach((button) => {
            button.disabled = isBusy;
        });
    }

    function showLoading() {
        setSettingsBusy(true);
        app.showMessage('settings-message', 'Loading exchange rates...');
    }

    function showLoadedRates(message) {
        app.showMessage('app-message', '');
        app.showMessage('settings-message', message, 'success');
        app.refreshOpenScreen();
    }

    async function saveSettings() {
        const url = document.getElementById('settings-url').value.trim();
        if (!url) {
            app.showMessage('settings-message',
                'Please enter a URL, or use Reset to Default.', 'error');
            return;
        }
        showLoading();

        try {
            await exchangeService.loadRates(url);
            // save the URL only if loading from it worked
            exchangeService.saveUrl(url);
            showSavedUrl();
            showLoadedRates('Exchange rates loaded and URL saved.');
        } catch (error) {
            app.showMessage('settings-message',
                `The URL was not saved. ${error.message}`, 'error');
        } finally {
            setSettingsBusy(false);
        }
    }

    async function resetSettings() {
        exchangeService.resetUrl();
        showSavedUrl();
        showLoading();

        try {
            await exchangeService.loadRates(exchangeService.defaultUrl);
            showLoadedRates('Default URL restored and exchange rates loaded.');
        } catch (error) {
            app.showMessage('settings-message',
                'Default URL restored, but the rates were not loaded, ' +
                `so the saved or default rates are used. ${error.message}`,
                'error');
        } finally {
            setSettingsBusy(false);
        }
    }

    // buttons stay locked so this load can't override a newer one
    async function loadRatesOnStart() {
        setSettingsBusy(true);
        try {
            await exchangeService.loadRates(exchangeService.getUrl());
            app.refreshOpenScreen();
        } catch (error) {
            app.showMessage('app-message',
                'Could not load exchange rates, so stored or default ' +
                `rates are used. ${error.message}`, 'error');
        } finally {
            setSettingsBusy(false);
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        showSavedUrl();
        app.onSubmit('settings-form', saveSettings);
        const resetButton = document.getElementById('settings-reset');
        resetButton.addEventListener('click', resetSettings);
        app.onScreenShown('screen-settings', showSavedUrl);
        loadRatesOnStart();
    });
}());
