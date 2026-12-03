describe('Complaint approval and escalation workflow', () => {
  it('CPO submits for approval, Terminal Supervisor approves the resolution', () => {
    // CPO creates the complaint
    cy.loginAs('cpo');
    cy.visit('http://173.230.136.155:3012/dashboard');
    cy.addComplaintFromDashboard();

    // Terminal Supervisor assigns it specifically back to the same CPO
    cy.loginAs('terminalSupervisor');
    cy.visit('http://173.230.136.155:3012/dashboard');
    cy.env(['users']).then(({ users }) => {
      cy.assignNewComplaintToOfficer(users.cpo.email);
    });

    // That same CPO acts on it
    cy.loginAs('cpo');
    cy.visit('http://173.230.136.155:3012/dashboard');
    cy.openComplaintWithStatus('Opened');
    cy.sendMessage('Test message from Cypress automation.');
    cy.submitComplaintForApproval(
      'This complaint has been reviewed and resolved satisfactorily.'
    );

    // Terminal Supervisor approves the resolution
    cy.loginAs('terminalSupervisor');
    cy.visit('http://173.230.136.155:3012/dashboard');
    cy.approveResolution();
  });

  it('CPO escalates, Terminal Supervisor approves the escalation', () => {
    cy.loginAs('cpo');
    cy.visit('http://173.230.136.155:3012/dashboard');
    cy.addComplaintFromDashboard();

    cy.loginAs('terminalSupervisor');
    cy.visit('http://173.230.136.155:3012/dashboard');
    cy.env(['users']).then(({ users }) => {
      cy.assignNewComplaintToOfficer(users.cpo.email);
    });

    cy.loginAs('cpo');
    cy.visit('http://173.230.136.155:3012/dashboard');
    cy.openComplaintWithStatus('Opened');
    cy.sendMessage('Test message from Cypress automation.');
    cy.escalateComplaint(
      'This complaint requires escalation due to the severity and complexity of the issue reported.'
    );

    cy.loginAs('terminalSupervisor');
    cy.visit('http://173.230.136.155:3012/dashboard');
    cy.approveEscalation();
  });
});