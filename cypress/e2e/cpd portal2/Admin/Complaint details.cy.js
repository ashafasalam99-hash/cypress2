describe('Admin Dashboard - Complaint Management', () => {

  beforeEach(() => {
    cy.loginAs('fouHead');
    cy.visit('http://173.230.136.155:3012/dashboard');
  });

  it('allows admin to message and assign a new complaint', () => {

    // Open sidebar
    cy.get('button:has(svg.lucide-menu)')
      .should('be.visible')
      .click();

    // Open All Complaints
    cy.get('button')
      .contains('All Complaints')
      .first()
      .click({ force: true });

    // Open a complaint with New status
    cy.contains('tr', 'New')
      .should('be.visible')
      .click();

    // Message box is now a rich-text editor; sendMessage handles it
    cy.sendMessage('Test message from Cypress automation.');

// Assign the complaint
    cy.get('button')
      .contains('Assign')
      .scrollIntoView()
      .should('be.visible')
      .click();

// Select officer
    // Select officer
    cy.selectRandomCustomDropdown('Select an Officer');

// Confirm assignment
    cy.get('button.bg-ncaa-blue')
      .contains('Assign')
      .should('be.visible')
      .and('not.be.disabled')
      .scrollIntoView()
      .click({ force: true });

// Dismiss the confirmation popup that appears after a successful assign
    cy.contains('button', /done/i).click();

  });

});