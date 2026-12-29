// Pie chart (totals per category) and bar chart (totals per month)
// Uses the shared helpers of app.js and the Chart.js library

/*
 * Module pattern: the functions of the two chart screens stay in their own
 * scope, so they add nothing to the global one.
 */
(function () {
    // Mistakes like an undeclared variable throw instead of passing silently
    'use strict';

    // Shown when the chosen period has nothing to draw
    const noCostsMessage = 'No costs found for this period';
    const noLibraryMessage =
        'The chart library did not load. Please reload the page.';
    // Twelve colors, after that they start to repeat
    const pieColors = ['#36a2eb', '#ff6384', '#ff9f40', '#ffcd56', '#4bc0c0',
        '#9966ff', '#c9cbcf', '#8dd17e', '#e377c2', '#8c564b', '#1f77b4',
        '#bcbd22'];
    // The bars use the first color of the pie
    const barColor = pieColors[0];

    // Chart.js comes from a CDN, so it may be missing
    function isChartLibraryLoaded() {
        return typeof Chart !== 'undefined';
    }

    // A canvas holds one chart only, so the old one is destroyed first
    function removeChart(canvasId) {
        if (!isChartLibraryLoaded()) {
            return;
        }
        // Chart.js remembers which chart belongs to which canvas
        const oldChart = Chart.getChart(canvasId);
        if (oldChart) {
            oldChart.destroy();
        }
    }

    // Pie chart

    /*
     * Data structure: a Map from a category to its total, which also keeps the
     * categories in the order they first appear.
     */
    function getCategoryTotals(costs, currency, rates) {
        // One entry for every category that has costs
        const totals = new Map();
        costs.forEach((cost) => {
            // Every cost is converted before it is added
            const convertedSum =
                db.convert(cost.sum, cost.currency, currency, rates);
            // A category that was not seen yet starts from 0
            const sum = (totals.get(cost.category) || 0) + convertedSum;
            totals.set(cost.category, sum);
        });
        // Not rounded yet, only shown amounts are
        return totals;
    }

    // The amount is in the label, so the legend shows it without hovering
    function getPieData(totals, currency) {
        const labels = [];
        const amounts = [];
        totals.forEach((total, category) => {
            labels.push(`${category}: ${total.toFixed(2)} ${currency}`);
            // Rounded to two digits for the tooltip
            amounts.push(Math.round(total * 100) / 100);
        });
        // The shape that Chart.js expects
        return {
            labels: labels,
            datasets: [{data: amounts, backgroundColor: pieColors}]
        };
    }

    // Draws a new pie chart on the canvas
    function createPieChart(chartData) {
        new Chart(document.getElementById('pie-canvas'), {
            type: 'pie',
            data: chartData,
            // The legend is under the pie, so it stays on the screen
            options: {plugins: {legend: {position: 'bottom'}}}
        });
    }

    // The title and the pie of a report that has costs
    function showPie(report) {
        const currency = report.total.currency;
        document.getElementById('pie-title').textContent =
            `${app.monthNames[report.month - 1]} ${report.year} (${currency})`;
        // The same rates for every cost of the pie
        const rates = db.getRates();
        const totals = getCategoryTotals(report.costs, currency, rates);
        createPieChart(getPieData(totals, currency));
    }

    // Shows the pie chart of the chosen month
    function drawPieChart() {
        const month = app.readNumber('pie-month');
        const year = app.readNumber('pie-year');
        const currency = document.getElementById('pie-currency').value;
        // Whatever was drawn before is removed
        document.getElementById('pie-title').textContent = '';
        removeChart('pie-canvas');
        // Without the library there is nothing to draw with
        if (!isChartLibraryLoaded()) {
            app.showMessage('pie-message', noLibraryMessage, 'error');
            return;
        }

        // Damaged data in LocalStorage makes getReport throw
        try {
            const report = app.openDatabase().getReport(currency, year, month);
            if (report.costs.length === 0) {
                app.showMessage('pie-message', noCostsMessage);
                return;
            }
            // A 'no costs' message of the last choice would be wrong now
            app.showMessage('pie-message', '');
            showPie(report);
        } catch (error) {
            // Without this, damaged data would leave an unexplained gap
            app.showMessage('pie-message',
                `Could not show the chart: ${error.message}`, 'error');
        }
    }

    // Bar chart

    // Twelve monthly reports, one for each month of the year
    function getMonthlyReports(currency, year) {
        const database = app.openDatabase();
        // The index of January is 0, and its month number is 1
        return app.monthNames.map((name, index) =>
            database.getReport(currency, year, index + 1));
    }

    // Draws twelve bars, one for the total of every month
    function createBarChart(totals, label) {
        new Chart(document.getElementById('bar-canvas'), {
            type: 'bar',
            data: {
                // Chart.js gets its own copy of the frozen list
                labels: app.monthNames.slice(),
                datasets: [
                    {label: label, data: totals, backgroundColor: barColor}]
            },
            options: {
                // A click on a legend would hide all the bars
                plugins: {legend: {display: false}},
                scales: {
                    // autoSkip off so that all 12 month names are written
                    x: {ticks: {autoSkip: false}},
                    // The y axis starts at zero, so the bars compare fairly
                    y: {beginAtZero: true}
                }
            }
        });
    }

    // The title and the bars of the twelve reports of a year
    function showBars(reports, year, currency) {
        const totals = reports.map((report) => report.total.sum);
        // An empty year still shows the twelve months, with a message
        const isEmpty = reports.every((report) => report.costs.length === 0);
        app.showMessage('bar-message', isEmpty ? noCostsMessage : '');
        // Above the chart, like the title of the pie chart
        const label = `Total costs in ${year} (${currency})`;
        document.getElementById('bar-title').textContent = label;
        createBarChart(totals, label);
    }

    // Shows the bar chart of the chosen year
    function drawBarChart() {
        const year = app.readNumber('bar-year');
        const currency = document.getElementById('bar-currency').value;
        document.getElementById('bar-title').textContent = '';
        removeChart('bar-canvas');
        // Without the library there is nothing to draw with
        if (!isChartLibraryLoaded()) {
            app.showMessage('bar-message', noLibraryMessage, 'error');
            return;
        }

        // getReport throws when the stored data is damaged
        try {
            showBars(getMonthlyReports(currency, year), year, currency);
        } catch (error) {
            // The reason is shown instead of an empty chart
            app.showMessage('bar-message',
                `Could not show the chart: ${error.message}`, 'error');
        }
    }

    // The lists are filled and both forms are connected once
    document.addEventListener('DOMContentLoaded', () => {
        app.fillMonthSelect('pie-month');
        app.fillYearSelect('pie-year');
        app.fillCurrencySelect('pie-currency');
        app.fillYearSelect('bar-year');
        app.fillCurrencySelect('bar-currency');
        // Each form draws its own chart
        app.onSubmit('pie-form', drawPieChart);
        app.onSubmit('bar-form', drawBarChart);
        // Costs or rates may have changed while another screen was open
        app.onScreenShown('screen-pie', drawPieChart);
        app.onScreenShown('screen-bar', drawBarChart);
    });
}());
