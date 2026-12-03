const BASE = 'http://173.230.136.155:3012';

// Airlines that have a representative on the test env, so "Send to Airline"
// works. Picked at random per run.
const AIRLINES = ['Azman Air', 'Delta Airline', 'Air Peace', 'Arik Air'];
const pickAirline = () => Cypress._.sample(AIRLINES);

// Shared tail: FOU Head assigns to FOU CPO -> FOU CPO sends to airline and
// submits for approval -> FOU Head approves the resolution.
// headStatus: status the FOU Head sees it under when assigning.
// cpoStatus: status the FOU CPO sees it under (an escalated complaint keeps
// 'Escalated' after assignment; a landing-page one becomes 'Opened').
function fouHandling(headStatus, cpoStatus) {
  cy.loginAs('fouHead');
  cy.visit(`${BASE}/dashboard`);
  cy.env(['users']).then(({ users }) => {
    cy.assignNewComplaintToOfficer(
      users.fouCPO.email,
      headStatus,
      'FOU Head message before assigning to the FOU CPO.'
    );
  });

  cy.loginAs('fouCPO');
  cy.visit(`${BASE}/dashboard`);
  cy.openComplaintWithStatus(cpoStatus);
  cy.sendMessage('FOU CPO response before sending to the airline.');
  cy.sendToAirline();
  cy.submitComplaintForApproval(
    'The airline has responded and this complaint is resolved satisfactorily.'
  );

  cy.loginAs('fouHead');
  cy.visit(`${BASE}/dashboard`);
  cy.approveResolution();
}

describe('Full complaint lifecycle', () => {
  it('Route 1: CPO lodges, escalates, FOU handles through to resolution', () => {
    cy.loginAs('cpo');
    cy.visit(`${BASE}/dashboard`);
    cy.addComplaintFromDashboard(pickAirline());

    cy.loginAs('terminalSupervisor');
    cy.visit(`${BASE}/dashboard`);
    cy.env(['users']).then(({ users }) => {
      cy.assignNewComplaintToOfficer(users.cpo.email);
    });

    cy.loginAs('cpo');
    cy.visit(`${BASE}/dashboard`);
    cy.openComplaintWithStatus('Opened');
    cy.sendMessage('Test message from Cypress automation.');
    cy.escalateComplaint(
      'This complaint requires escalation due to the severity and complexity of the issue reported.'
    );

    cy.loginAs('terminalSupervisor');
    cy.visit(`${BASE}/dashboard`);
    // Terminal Supervisor tests the message box before approving.
    cy.approveEscalation('Terminal Supervisor message test from Cypress.');

    fouHandling('Escalated', 'Escalated');
  });

  it('Route 2: public landing-page complaint goes straight to FOU', () => {
    cy.visit(`${BASE}/`);
    cy.contains('a, button', /file a complaint/i).click();
    cy.fillAndSubmitComplaintForm(pickAirline());

    fouHandling('New', 'Opened');
  });
});
