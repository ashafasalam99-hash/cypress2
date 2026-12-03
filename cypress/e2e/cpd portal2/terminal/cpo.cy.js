describe('Cross-role workflow: CPO creates, Terminal Supervisor assigns', () => {
  it('flows the newest complaint from creation through to assignment', () => {
    cy.loginAs('cpo');
    cy.visit('http://173.230.136.155:3012/dashboard');

    // addComplaintFromDashboard() still yields the PNR (it's generated
    // regardless), logged here just for visibility in the command log.
    cy.addComplaintFromDashboard().then((pnr) => {
      cy.log(`CPO created a complaint (PNR: ${pnr})`);

      // Switch identity entirely -- cy.session() swaps cookies/storage
      // cleanly, same pattern as the cross-role example in the original guide.
      cy.loginAs('terminalSupervisor');
      cy.visit('http://173.230.136.155:3012/dashboard');

      // Table is sorted newest-first and fresh complaints start as New,
      // so the standard "first New row" logic already targets this one.
      cy.assignNewComplaintToOfficer();
    });
  });
});