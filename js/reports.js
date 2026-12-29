// Detailed report screen: all costs of a chosen month with their total
// Uses the shared helpers of app.js

/*
 * Module pattern: the functions of this screen stay in their own scope, so
 * they add nothing to the global one.
 */
(function () {
    // Mistakes like an undeclared variable throw instead of passing silently
    'use strict';

    // One table row for one cost of the report
    function createReportRow(cost) {
        const row = document.createElement('tr');
        // Every cost keeps its original currency, only the total is converted
        const cellTexts = [String(cost.date.day), cost.category,
            cost.description, cost.sum.toFixed(2), cost.currency];
        cellTexts.forEach((cellText) => {
            const cell = document.createElement('td');
            // The order of the cells is the order of the table headers
            cell.textContent = cellText;
            row.appendChild(cell);
        });
        return row;
    }

    // Removes the previous report, so old rows never show for a new choice
    function clearReport() {
        document.getElementById('report-body').textContent = '';
        document.getElementById('report-total').textContent = '';
        document.getElementById('report-title').textContent = '';
        // The table stays hidden until there are rows to show
        document.getElementById('report-table').hidden = true;
        app.showMessage('report-message', '');
    }

    // Fills the title, the rows and the total of a report that has costs
    function drawReport(report, period) {
        document.getElementById('report-title').textContent =
            `${period} (totals in ${report.total.currency})`;
        const body = document.getElementById('report-body');
        // One row for every cost, in the order they were added
        report.costs.forEach((cost) => {
            body.appendChild(createReportRow(cost));
        });
        document.getElementById('report-total').textContent =
            `Total: ${report.total.sum.toFixed(2)} ${report.total.currency}`;
        // Shown only now, so an empty table is never seen
        document.getElementById('report-table').hidden = false;
    }

    // Reads the chosen period and shows the report of that month
    function showReport() {
        const month = app.readNumber('report-month');
        const year = app.readNumber('report-year');
        const currency = document.getElementById('report-currency').value;
        // Nothing of an earlier report stays on the screen
        clearReport();

        // Damaged data in LocalStorage makes getReport throw
        try {
            const report = app.openDatabase().getReport(currency, year, month);
            const period = `${app.monthNames[month - 1]} ${year}`;
            if (report.costs.length === 0) {
                // No rows, so only a message is shown
                app.showMessage('report-message',
                    `No costs found for ${period}.`);
                return;
            }
            drawReport(report, period);
        } catch (error) {
            // The reason is shown instead of an empty screen
            app.showMessage('report-message',
                `Could not load the report: ${error.message}`, 'error');
        }
    }

    // The lists are filled and the form is connected once
    document.addEventListener('DOMContentLoaded', () => {
        app.fillMonthSelect('report-month');
        app.fillYearSelect('report-year');
        app.fillCurrencySelect('report-currency');
        app.onSubmit('report-form', showReport);
        // Costs or rates may have changed while another screen was open
        app.onScreenShown('screen-report', showReport);
    });
}());
