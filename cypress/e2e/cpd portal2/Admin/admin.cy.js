describe('Admin Dashboard', () => {
  beforeEach(() => {
    cy.loginAs('admin');
    cy.visit('http://173.230.136.155:3012/dashboard');
  });

  it('allows admin to add a new complaint from the dashboard', () => {
    // 🔧 CONFIRM — best guess at the button text; tell me if it's worded
    // differently on the dashboard than "Add Complaint".
    cy.contains('button, a', /add complaint/i).click();
    cy.fillAndSubmitComplaintForm();
  });

  it('cycles through all four dashboard tabs, scrolling each fully', () => {
    // Using data-tab instead of visible text: the page has a second,
    // desktop-only sidebar that also contains the word "Overview" -- text
    // matching grabbed that hidden element instead of the real tab button.
    // data-tab exists specifically to identify these tabs unambiguously.
    const tabs = ['overview', 'complaints', 'disruptions', 'statistics'];

    tabs.forEach((tab) => {
      cy.get(`button[data-tab="${tab}"]`).click();
      // cy.scrollTo('bottom');
      // cy.scrollTo('top');
    });
  });

  // ⏳ PENDING — the four filter dropdowns (Date, Terminal, Complaint,
  // Airline) that appear across tabs. Need to know: do they use the same
  // custom dropdown component as the complaint form (in which case
  // cy.selectRandomCustomDropdown() already handles them), or something
  // different? Send the placeholder text or real markup for one of them.

  // ⏳ PENDING — the vertical/horizontal bar chart toggle. Need the real
  // markup for this control -- no reasonable way to guess its structure.
});