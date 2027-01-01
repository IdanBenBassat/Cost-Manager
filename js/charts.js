// Pie chart by category and bar chart by month (uses Chart.js)

(function () {
    'use strict';

    const noCostsMessage = 'No costs found for this period';
    const noLibraryMessage =
        'The chart library did not load. Please reload the page.';
    const pieColors = ['#36a2eb', '#ff6384', '#ff9f40', '#ffcd56', '#4bc0c0',
        '#9966ff', '#c9cbcf', '#8dd17e', '#e377c2', '#8c564b', '#1f77b4',
        '#bcbd22'];
    const barColor = pieColors[0];

    // Chart.js comes from a CDN and might fail to load
    function isChartLibraryLoaded() {
        return typeof Chart !== 'undefined';
    }

    // the old chart must be destroyed before reusing the canvas
    function removeChart(canvasId) {
        if (!isChartLibraryLoaded()) {
            return;
        }
        const oldChart = Chart.getChart(canvasId);
        if (oldChart) {
            oldChart.destroy();
        }
    }

    function getCategoryTotals(costs, currency, rates) {
        const totals = new Map();
        costs.forEach((cost) => {
            const convertedSum =
                db.convert(cost.sum, cost.currency, currency, rates);
            const sum = (totals.get(cost.category) || 0) + convertedSum;
            totals.set(cost.category, sum);
        });
        return totals;
    }

    function getPieData(totals, currency) {
        const labels = [];
        const amounts = [];
        totals.forEach((total, category) => {
            // the amount is in the label so it shows without hovering
            labels.push(`${category}: ${total.toFixed(2)} ${currency}`);
            amounts.push(Math.round(total * 100) / 100);
        });
        return {
            labels: labels,
            datasets: [{data: amounts, backgroundColor: pieColors}]
        };
    }

    function createPieChart(chartData) {
        new Chart(document.getElementById('pie-canvas'), {
            type: 'pie',
            data: chartData,
            options: {plugins: {legend: {position: 'bottom'}}}
        });
    }

    function showPie(report) {
        const currency = report.total.currency;
        document.getElementById('pie-title').textContent =
            `${app.monthNames[report.month - 1]} ${report.year} (${currency})`;
        const rates = db.getRates();
        const totals = getCategoryTotals(report.costs, currency, rates);
        createPieChart(getPieData(totals, currency));
    }

    function drawPieChart() {
        const month = app.readNumber('pie-month');
        const year = app.readNumber('pie-year');
        const currency = document.getElementById('pie-currency').value;
        document.getElementById('pie-title').textContent = '';
        removeChart('pie-canvas');
        if (!isChartLibraryLoaded()) {
            app.showMessage('pie-message', noLibraryMessage, 'error');
            return;
        }

        try {
            const report = app.openDatabase().getReport(currency, year, month);
            if (report.costs.length === 0) {
                app.showMessage('pie-message', noCostsMessage);
                return;
            }
            app.showMessage('pie-message', '');
            showPie(report);
        } catch (error) {
            app.showMessage('pie-message',
                `Could not show the chart: ${error.message}`, 'error');
        }
    }

    function getMonthlyReports(currency, year) {
        const database = app.openDatabase();
        return app.monthNames.map((name, index) =>
            database.getReport(currency, year, index + 1));
    }

    function createBarChart(totals, label) {
        new Chart(document.getElementById('bar-canvas'), {
            type: 'bar',
            data: {
                // pass a copy, our array is frozen
                labels: app.monthNames.slice(),
                datasets: [
                    {label: label, data: totals, backgroundColor: barColor}]
            },
            options: {
                plugins: {legend: {display: false}},
                scales: {
                    // show all 12 month names
                    x: {ticks: {autoSkip: false}},
                    y: {beginAtZero: true}
                }
            }
        });
    }

    function showBars(reports, year, currency) {
        const totals = reports.map((report) => report.total.sum);
        // an empty year still gets a chart, plus a message
        const isEmpty = reports.every((report) => report.costs.length === 0);
        app.showMessage('bar-message', isEmpty ? noCostsMessage : '');
        const label = `Total costs in ${year} (${currency})`;
        document.getElementById('bar-title').textContent = label;
        createBarChart(totals, label);
    }

    function drawBarChart() {
        const year = app.readNumber('bar-year');
        const currency = document.getElementById('bar-currency').value;
        document.getElementById('bar-title').textContent = '';
        removeChart('bar-canvas');
        if (!isChartLibraryLoaded()) {
            app.showMessage('bar-message', noLibraryMessage, 'error');
            return;
        }

        try {
            showBars(getMonthlyReports(currency, year), year, currency);
        } catch (error) {
            app.showMessage('bar-message',
                `Could not show the chart: ${error.message}`, 'error');
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        app.fillMonthSelect('pie-month');
        app.fillYearSelect('pie-year');
        app.fillCurrencySelect('pie-currency');
        app.fillYearSelect('bar-year');
        app.fillCurrencySelect('bar-currency');
        app.onSubmit('pie-form', drawPieChart);
        app.onSubmit('bar-form', drawBarChart);
        app.onScreenShown('screen-pie', drawPieChart);
        app.onScreenShown('screen-bar', drawBarChart);
    });
}());
