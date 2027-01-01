// Detailed report for a selected month and year

(function () {
    'use strict';

    function createReportRow(cost) {
        const row = document.createElement('tr');
        const cellTexts = [String(cost.date.day), cost.category,
            cost.description, cost.sum.toFixed(2), cost.currency];
        cellTexts.forEach((cellText) => {
            const cell = document.createElement('td');
            cell.textContent = cellText;
            row.appendChild(cell);
        });
        return row;
    }

    // clear the old report so it won't stay under a new selection
    function clearReport() {
        document.getElementById('report-body').textContent = '';
        document.getElementById('report-total').textContent = '';
        document.getElementById('report-title').textContent = '';
        document.getElementById('report-table').hidden = true;
        app.showMessage('report-message', '');
    }

    function drawReport(report, period) {
        document.getElementById('report-title').textContent =
            `${period} (totals in ${report.total.currency})`;
        const body = document.getElementById('report-body');
        report.costs.forEach((cost) => {
            body.appendChild(createReportRow(cost));
        });
        document.getElementById('report-total').textContent =
            `Total: ${report.total.sum.toFixed(2)} ${report.total.currency}`;
        document.getElementById('report-table').hidden = false;
    }

    function showReport() {
        const month = app.readNumber('report-month');
        const year = app.readNumber('report-year');
        const currency = document.getElementById('report-currency').value;
        clearReport();

        try {
            const report = app.openDatabase().getReport(currency, year, month);
            const period = `${app.monthNames[month - 1]} ${year}`;
            if (report.costs.length === 0) {
                app.showMessage('report-message',
                    `No costs found for ${period}.`);
                return;
            }
            drawReport(report, period);
        } catch (error) {
            app.showMessage('report-message',
                `Could not load the report: ${error.message}`, 'error');
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        app.fillMonthSelect('report-month');
        app.fillYearSelect('report-year');
        app.fillCurrencySelect('report-currency');
        app.onSubmit('report-form', showReport);
        // costs or rates may have changed in the meantime
        app.onScreenShown('screen-report', showReport);
    });
}());
