const rolePermissions = {
  admin: { canAddComplaint: true, canAssignToCpo: true },
  fouHead: { canAddComplaint: true, canAssignToCpo: true },
  fouCPO: { canAddComplaint: true, canAssignToCpo: false },
  terminalSupervisor: { canAddComplaint: true, canAssignToCpo: true },
  cpo: { canAddComplaint: true, canAssignToCpo: false },
  // ⏳ shiftSupervisor: { canAddComplaint: true, canAssignToCpo: true },
  // -- need credentials for this role before it can be added here.

  // ⏳ Also pending: Data Officer, and "Sta Officer" (confirm exact role
  // name + get credentials). Add each only once we've confirmed what they
  // can actually do -- see reasoning in chat before filling these in.
};

Object.entries(rolePermissions).forEach(([role, permissions]) => {
  describe(`Complaint permissions - ${role}`, () => {
    beforeEach(() => {
      cy.loginAs(role);
      cy.visit('http://173.230.136.155:3012/dashboard');
    });

    if (permissions.canAddComplaint) {
      it('can add a new complaint', () => {
        cy.addComplaintFromDashboard();
      });
    }

    if (permissions.canAssignToCpo) {
      it('can assign a New complaint to an officer', () => {
        cy.assignNewComplaintToOfficer();
      });
    } else {
      it('cannot assign a complaint', () => {
        cy.get('button:has(svg.lucide-menu)').should('be.visible').click();
        cy.get('button').contains('All Complaints').first().click({ force: true });
        cy.contains('tr', 'New').should('be.visible').click();

        // Confirmed: the Assign button doesn't render at all for roles
        // without this permission (not just disabled).
        cy.get('button').contains('Assign').should('not.exist');
      });
    }
  });
});