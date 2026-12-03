// September 2026 timesheet automation.
// Flow: login -> sidebar -> Timesheets -> Create -> fill row -> Save, per weekday.
// Leave: 21-30 September are skipped.

const TARGET_YEAR = 2026;
const TARGET_MONTH = 9; // September
const LEAVE_FROM = 21;
const LEAVE_TO = 30;

// Days already entered in the ERP (avoid duplicates on re-runs). Empty this
// list if you delete those rows and want the script to recreate them.
const ALREADY_ENTERED = [1, 2, 3, 4, 7, 8, 9, 10, 11, 14, 15];

// Test switch: when non-empty, only these days are entered. Empty = all days.
const ONLY_DAYS = [];

// Same project/task/description cycle as August.
const timesheetEntries = [
  { project: 'Axendit - CertumSSL', task: 'SSL Issuance', description: 'Issuance', hours: 8 },
  { project: 'Axendit - CertumSSL', task: 'SSL Support', description: 'Supporting client', hours: 8 },
  { project: 'NCAA CPD v2', task: 'Functionality testing', description: 'Testing the web application', hours: 8 },
  { project: 'NCAA CPD v2', task: 'Testing', description: 'Testing the mobile application', hours: 8 },
  { project: 'NCAA CPD v2', task: 'Testing', description: 'Meeting with the team', hours: 8 },
  { project: 'GBB - 1GOV', task: 'Ministry of Humanitarian 1 GOV', description: 'Writing TOBE documentation', hours: 8 },
];

function getWorkingDays(year, month /* 1-indexed */) {
  const dates = [];
  const daysInMonth = new Date(year, month, 0).getDate();
  for (let day = 1; day <= daysInMonth; day++) {
    const dow = new Date(year, month - 1, day).getDay(); // 0 = Sun, 6 = Sat
    if (dow === 0 || dow === 6) continue;
    if (day >= LEAVE_FROM && day <= LEAVE_TO) continue;
    dates.push(new Date(year, month - 1, day));
  }
  return dates;
}

// This instance expects DD/MM/YYYY.
function formatDate(date) {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${date.getFullYear()}`;
}

// testIsolation off: keep the logged-in Timesheets page between entries.
describe('Odoo Timesheet Automation - September', { testIsolation: false, viewportWidth: 1920, viewportHeight: 1080 }, () => {
  before(() => {
    cy.viewport(1920, 1080); // wide enough that all list columns are visible
    cy.odooLogin();
    cy.odooGoToTimesheets();
  });

  getWorkingDays(TARGET_YEAR, TARGET_MONTH).forEach((date, index) => {
    // Cycle position counts every working day, so skipped days don't shift it.
    const entry = timesheetEntries[index % timesheetEntries.length];
    if (ALREADY_ENTERED.includes(date.getDate())) return;
    if (ONLY_DAYS.length && !ONLY_DAYS.includes(date.getDate())) return;

    it(`creates timesheet entry for ${formatDate(date)} (${entry.project})`, () => {
      cy.odooCreateTimesheetRow();
      cy.odooSelectDate(formatDate(date));
      cy.odooSelectProject(entry.project);
      cy.odooSelectTask(entry.task);
      cy.odooEnterDescription(entry.description);
      cy.odooEnterHours(entry.hours);
      cy.odooSaveRow();
    });
  });
});
