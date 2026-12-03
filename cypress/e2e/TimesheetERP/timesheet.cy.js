// cypress/e2e/odoo_timesheet.cy.js
//
// Automates filling in Odoo timesheet entries for every weekday in a
// given month. See cypress/support/odoo-commands.js for the underlying
// commands, and README-odoo-timesheet.md for which selectors still
// need to be confirmed against your actual Odoo instance before this
// will run end-to-end.

// ---- Configuration -------------------------------------------------
const TARGET_YEAR = 2026;
const TARGET_MONTH = 8; // August (1-indexed for readability)

// If you've navigated to Timesheets by hand once, paste the URL from
// your address bar here - it's more reliable than clicking through
// the apps menu. Leave null to fall back to the menu-click flow.
const TIMESHEETS_URL = null; // e.g. 'https://erp.axendit.com/odoo/timesheets'

// Cycle of project/task/description combinations. August has more
// weekdays than rows here, so entries repeat in order - change this
// if your actual assignment isn't a simple repeating cycle.
const timesheetEntries = [
  { project: 'Axendit - CertumSSL', task: 'SSL Issuance', description: 'Issuance', hours: 8 },
  { project: 'Axendit - CertumSSL', task: 'SSL Support', description: 'Supporting client', hours: 8 },
  { project: 'NCAA CPD v2', task: 'Functionality testing', description: 'Testing the web application', hours: 8 },
  { project: 'NCAA CPD v2', task: 'Testing', description: 'Testing the mobile application', hours: 8 },
  { project: 'NCAA CPD v2', task: 'Testing', description: 'Meeting with the team', hours: 8 },
  { project: 'GBB - 1GOV', task: 'Ministry of Humanitarian 1 GOV', description: 'Writing TOBE documentation', hours: 8 },
];

// ---- Helpers ---------------------------------------------------------
function getWeekdaysInMonth(year, month /* 1-indexed */) {
  const dates = [];
  const daysInMonth = new Date(year, month, 0).getDate();
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month - 1, day);
    const dow = date.getDay(); // 0 = Sun, 6 = Sat
    if (dow !== 0 && dow !== 6) dates.push(date);
  }
  return dates;
}

function formatDate(date) {
  // TODO: confirm this matches your Odoo instance's expected input
  // format (MM/DD/YYYY assumed here - could be DD/MM/YYYY).
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${mm}/${dd}/${date.getFullYear()}`;
}

// ---- Test --------------------------------------------------------
describe('Odoo Timesheet Automation - August', () => {
  before(() => {
    cy.odooLogin();
    cy.odooGoToTimesheets(TIMESHEETS_URL);
  });

  const weekdays = getWeekdaysInMonth(TARGET_YEAR, TARGET_MONTH);

  weekdays.forEach((date, index) => {
    const entry = timesheetEntries[index % timesheetEntries.length];

    it(`creates timesheet entry for ${formatDate(date)} (${entry.project})`, () => {
      cy.odooCreateTimesheetRow();
      cy.odooSelectDate(formatDate(date));
      cy.odooSelectProject(entry.project);
      cy.odooSelectTask(entry.task);
      cy.odooEnterDescription(entry.description);
      cy.odooEnterHours(entry.hours);
      cy.odooSaveRow();

      // Verify the row reflects what we entered
      cy.get('.o_data_row').last().within(() => {
        cy.get('[name="project_id"]').should('contain.text', entry.project);
        cy.get('[name="task_id"]').should('contain.text', entry.task);
        cy.get('[name="unit_amount"]').should('contain.text', String(entry.hours));
      });
    });
  });
});