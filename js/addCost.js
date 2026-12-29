// The add cost screen: reads the form, checks it and saves the cost
// Uses the shared helpers of app.js

/*
 * Module pattern: the functions of this screen stay in their own scope, so
 * they add nothing to the global one.
 */
(function () {
    // Mistakes like an undeclared variable throw instead of passing silently
    'use strict';

    // A larger sum is almost surely a typing mistake
    const maxSum = 1000000000;
    // A double click would send the emptied form a second time
    const doubleClickDelay = 500;

    // The cost as the user typed it, with the sum as a number
    function readForm() {
        const descriptionInput = document.getElementById('add-description');
        // Form values are strings, only the sum has to become a number
        return {
            sum: Number(document.getElementById('add-sum').value),
            currency: document.getElementById('add-currency').value,
            category: document.getElementById('add-category').value,
            // Spaces around the description are not part of it
            description: descriptionInput.value.trim()
        };
    }

    // Checking the form

    /*
     * Pure function: returns the first problem of the cost as a message, or an
     * empty string when the cost can be saved.
     */
    function findCostProblem(cost) {
        // An empty field becomes 0, so it is caught here too
        if (!Number.isFinite(cost.sum) || cost.sum <= 0) {
            return 'Sum must be a positive number.';
        }
        if (cost.sum > maxSum) {
            return 'Sum is too large.';
        }
        // Money has at most two digits after the point
        if (Math.round(cost.sum * 100) / 100 !== cost.sum) {
            return 'Sum can have at most two digits after the point.';
        }
        if (!cost.currency) {
            return 'Please choose a currency.';
        }
        // The first option of the category list has an empty value
        if (!cost.category) {
            return 'Please choose a category.';
        }
        // The description was already trimmed, so spaces alone are empty
        if (!cost.description) {
            return 'Please enter a description.';
        }
        return '';
    }

    // The button is locked for a moment after a cost was saved
    function blockAddButton() {
        const button = document.querySelector('#add-form button');
        button.disabled = true;
        // By then the second click of a double click is over
        setTimeout(() => {
            button.disabled = false;
        }, doubleClickDelay);
    }

    // Tells the user what was saved
    function showSavedCost(cost) {
        // Two digits after the point, like the amounts in the report
        const amount = `${cost.sum.toFixed(2)} ${cost.currency}`;
        app.showMessage('add-message',
            `Cost added: ${cost.description}, ${amount}.`, 'success');
    }

    // Saves the cost of the form, or explains what is wrong with it
    function addCostFromForm() {
        const cost = readForm();
        const problem = findCostProblem(cost);
        // Only the first problem is shown
        if (problem) {
            app.showMessage('add-message', problem, 'error');
            return;
        }
        // Saving can fail, for example when LocalStorage is full
        try {
            // db.js checks the cost once more before saving it
            app.openDatabase().addCost(cost);
        } catch (error) {
            app.showMessage('add-message',
                `The cost was not saved. ${error.message}`, 'error');
            return;
        }
        // The form is emptied only after the cost is really saved
        document.getElementById('add-form').reset();
        blockAddButton();
        showSavedCost(cost);
    }

    // The screen is prepared once the page elements exist
    document.addEventListener('DOMContentLoaded', () => {
        app.fillCurrencySelect('add-currency');
        app.onSubmit('add-form', addCostFromForm);
    });
}());
