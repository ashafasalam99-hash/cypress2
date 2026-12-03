describe('Consumer Complaint Form (public)', () => {
  it('submits a complaint with randomized test data', () => {
    cy.visit('http://173.230.136.155:3012/');
    cy.contains('a, button', /file a complaint/i).click();
    cy.fillAndSubmitComplaintForm();
  });
});
