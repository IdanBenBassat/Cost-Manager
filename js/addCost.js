// Add Cost screen

(function () {
    'use strict';

    // anything bigger is probably a typo
    const maxSum = 1000000000;
    // stops a double click from submitting the empty form
    const doubleClickDelay = 500;

    function readForm() {
        const descriptionInput = document.getElementById('add-description');
        return {
            sum: Number(document.getElementById('add-sum').value),
            currency: document.getElementById('add-currency').value,
            category: document.getElementById('add-category').value,
            description: descriptionInput.value.trim()
        };
    }

    // returns the first problem to show the user, or '' if all is fine
    function findCostProblem(cost) {
        if (!Number.isFinite(cost.sum) || cost.sum <= 0) {
            return 'Sum must be a positive number.';
        }
        if (cost.sum > maxSum) {
            return 'Sum is too large.';
        }
        // no more than two decimal digits
        if (Math.round(cost.sum * 100) / 100 !== cost.sum) {
            return 'Sum can have at most two digits after the point.';
        }
        if (!cost.currency) {
            return 'Please choose a currency.';
        }
        if (!cost.category) {
            return 'Please choose a category.';
        }
        if (!cost.description) {
            return 'Please enter a description.';
        }
        return '';
    }

    function blockAddButton() {
        const button = document.querySelector('#add-form button');
        button.disabled = true;
        setTimeout(() => {
            button.disabled = false;
        }, doubleClickDelay);
    }

    function showSavedCost(cost) {
        const amount = `${cost.sum.toFixed(2)} ${cost.currency}`;
        app.showMessage('add-message',
            `Cost added: ${cost.description}, ${amount}.`, 'success');
    }

    function addCostFromForm() {
        const cost = readForm();
        const problem = findCostProblem(cost);
        if (problem) {
            app.showMessage('add-message', problem, 'error');
            return;
        }
        try {
            // can throw, for example when the storage is full
            app.openDatabase().addCost(cost);
        } catch (error) {
            app.showMessage('add-message',
                `The cost was not saved. ${error.message}`, 'error');
            return;
        }
        document.getElementById('add-form').reset();
        blockAddButton();
        showSavedCost(cost);
    }

    document.addEventListener('DOMContentLoaded', () => {
        app.fillCurrencySelect('add-currency');
        app.onSubmit('add-form', addCostFromForm);
    });
}());
