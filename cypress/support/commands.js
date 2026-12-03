import { faker } from '@faker-js/faker';

// ============================================================
// Generic field helpers
// ============================================================

// Finds the input/textarea associated with a label via its for/id pairing.
// Anchored regex so a short label can't accidentally match a longer one
// that contains it (e.g. "Address" vs "Email Address").
Cypress.Commands.add('fillFieldByLabel', (labelText, value) => {
  cy.contains('label', new RegExp(`^${labelText}`))
    .invoke('attr', 'for')
    .then((id) => cy.get(`#${id}`).clear().type(value));
});

// Opens a custom (non-native) dropdown by its placeholder text, then clicks
// a random option from the resulting list. Options are scoped to within
// [role="listbox"] -- the popup this style of accessible combobox opens --
// so this stays reliable even on busier pages where the same text styling
// might appear elsewhere for unrelated content.
Cypress.Commands.add('selectRandomCustomDropdown', (placeholderText) => {
  cy.contains(placeholderText).click();
  cy.get('[role="listbox"]')
    .find('div.text-sm.font-medium.text-slate-900.truncate')
    .then(($options) => {
      const random = Cypress._.sample($options.toArray());
      cy.wrap(random).click();
    });
});

// ============================================================
// Composite: fills and submits the entire complaint form
// ============================================================
// Used from both the public "File a Complaint" flow and the admin
// dashboard's "Add Complaint" flow -- same form, two entry points.
Cypress.Commands.add('fillAndSubmitComplaintForm', () => {
  // Captured so callers can identify this exact complaint later (e.g. for
  // a cross-role workflow where a different user needs to find it again).
  const pnr = faker.string.alphanumeric(6).toUpperCase();

  cy.fillFieldByLabel('Full Name', faker.person.fullName());
  cy.fillFieldByLabel('Email Address', faker.internet.email());

  cy.contains('label', /^Phone Number/)
    .parents('div').first()
    .find('input')
    .type(`234${faker.string.numeric(9)}`);

  cy.fillFieldByLabel('Address', faker.location.streetAddress());

  cy.selectRandomCustomDropdown('Select airline');

  cy.fillFieldByLabel('Location', faker.location.city());
  cy.fillFieldByLabel('Flight Number', `FL${faker.string.numeric(4)}`);

  // Terminal is pre-selected and locked for roles tied to a specific
  // terminal (e.g. CPO) -- the placeholder never appears for them, since
  // there's nothing to select. Only attempt this when it's actually there.
  cy.get('body').then(($body) => {
    if ($body.text().includes('Select Terminal')) {
      cy.selectRandomCustomDropdown('Select Terminal');
    }
  });

  // Date of Incident (calendar + time picker)
  cy.get('button[aria-haspopup="dialog"]').click();
  cy.get('.grid.grid-cols-7 button:not([disabled])').then(($days) => {
    // scrollIntoView() handles a randomly picked day sitting outside the
    // currently scrolled/visible area; force:true handles it being briefly
    // covered by another element. Together they cover both failure modes
    // that popover components like this commonly trigger.
    cy.wrap(Cypress._.sample($days.toArray())).scrollIntoView().click({ force: true });
  });
  cy.get('button[data-selected]').then(($times) => {
    // Same reasoning -- the time list is almost certainly a scrollable
    // container, so a randomly picked slot is very likely outside view.
    cy.wrap(Cypress._.sample($times.toArray())).scrollIntoView().click({ force: true });
  });
  cy.contains('button', 'Done').click();

  cy.selectRandomCustomDropdown('Select route');

  cy.fillFieldByLabel('PNR Number', pnr);
  cy.fillFieldByLabel('Baggage Tag', faker.string.alphanumeric(8).toUpperCase());

  cy.selectRandomCustomDropdown('Select type');

  cy.contains('label', /^Redress Sought/)
    .invoke('attr', 'for')
    .then((id) => {
      cy.get(`#${id}`).then(($el) => {
        if ($el.is('select')) {
          const options = [...$el[0].options].filter((o) => o.value);
          cy.wrap($el).select(Cypress._.sample(options).value);
        } else {
          cy.wrap($el).clear().type('Full refund requested');
        }
      });
    });

  cy.fillFieldByLabel('Complaint Description', faker.lorem.paragraph());

  cy.contains('button', /submit complaint/i).click();

  cy.contains(/complaint submitted|thank you|success/i, { timeout: 10000 }).should('be.visible');
  cy.contains('button', /close|go home/i).click();

  // Yields the PNR to whoever called this command, if they want it.
  // Existing callers that don't chain .then() are unaffected.
  cy.wrap(pnr);
});

// ============================================================
// Dashboard actions -- reused across roles for RBAC testing
// ============================================================

Cypress.Commands.add('submitComplaintForApproval', (message) => {
  // Using :contains() inside the selector string (not chained .contains())
  // so we get ALL matching buttons as a collection to filter -- chaining
  // .contains() after .get() collapses to one element immediately, which
  // caused the exact same bug with "Assign" earlier in this project.
  cy.get('button.bg-ncaa-blue:contains("Submit for Approval")')
    .filter(':visible')
    .first()
    .click();

  // 🔧 CONFIRM — assumes the overlay's textarea is the only visible one at
  // this point. If the original message-box textarea is still counted,
  // this may need tighter scoping to the overlay specifically.
  cy.get('textarea:visible').last().clear().type(message);

  // 🔧 CONFIRM — assumes the overlay's confirm button repeats the same
  // text, same pattern as Assign. Send its real outerHTML if this fails.
  cy.get('button.bg-ncaa-blue:contains("Submit for Approval")')
    .filter(':visible')
    .last()
    .should('not.be.disabled')
    .click({ force: true });

  cy.contains(/awaiting approval/i, { timeout: 10000 }).should('be.visible');
});

Cypress.Commands.add('escalateComplaint', (reason) => {
  cy.get('button.bg-red-50:contains("Escalate")')
    .filter(':visible')
    .first()
    .click();

  // 🔧 CONFIRM — same scoping assumption as above.
  cy.get('textarea:visible').last().clear().type(reason);

  // 🔧 CONFIRM — guessing "Submit Escalation" based on your description.
  // Send the real outerHTML if this doesn't match.
  cy.contains('button', /submit escalation/i)
    .filter(':visible')
    .last()
    .should('not.be.disabled')
    .click({ force: true });

  cy.contains(/awaiting escalation approval/i, { timeout: 10000 }).should('be.visible');
});

Cypress.Commands.add('sendMessage', (message) => {
  cy.get('textarea').scrollIntoView().should('be.visible').click().type(message);
  cy.get('button:has(svg.lucide-send)')
    .filter(':visible')
    .first()
    .scrollIntoView()
    .should('be.visible')
    .click();
});

Cypress.Commands.add('addComplaintFromDashboard', () => {
  cy.contains('button, a', /add complaint/i).click();
  cy.fillAndSubmitComplaintForm();
});

// Navigates Sidebar -> All Complaints -> opens the first row matching the
// given status. cy.contains() is case-insensitive by default, and none of
// our status strings are substrings of each other, so plain text matching
// is safe here (unlike the Address/Email Address situation earlier).
Cypress.Commands.add('openComplaintWithStatus', (status) => {
  cy.get('button:has(svg.lucide-menu)').should('be.visible').click();
  cy.get('button').contains('All Complaints').first().click({ force: true });
  cy.contains('tr', status).should('be.visible').click();
});

// Opens a custom dropdown and selects the option matching specific text
// (e.g. an officer's email), instead of a random one.
Cypress.Commands.add('selectCustomDropdownOption', (placeholderText, matchText) => {
  cy.contains(placeholderText).click();
  cy.get('[role="listbox"]')
    .contains('div.text-sm.font-medium.text-slate-900.truncate', matchText)
    .click();
});

Cypress.Commands.add('assignNewComplaintToOfficer', (officerEmail) => {
  cy.openComplaintWithStatus('New');

  // Open the assign panel
  cy.get('button').contains('Assign').scrollIntoView().should('be.visible').click();

  // If a specific officer's email was given, select that one; otherwise
  // pick randomly. Keeps existing calls with no argument working unchanged.
  if (officerEmail) {
    cy.selectCustomDropdownOption('Select an Officer', officerEmail);
  } else {
    cy.selectRandomCustomDropdown('Select an Officer');
  }

  // Confirm assignment -- targeted by its own class, not "Assign" text,
  // since .contains() would grab the trigger button instead of this one.
  cy.get('button.bg-ncaa-blue')
    .contains('Assign')
    .should('be.visible')
    .and('not.be.disabled')
    .scrollIntoView()
    .click({ force: true });

  // Dismiss the confirmation popup
  cy.contains('button', /done/i).click();
});

Cypress.Commands.add('approveResolution', () => {
  cy.openComplaintWithStatus('Awaiting Approval');
  cy.contains('button', 'Approve Resolution').scrollIntoView().should('be.visible').click();

  // Overlay pops up; targeted by its own class since "Approve" could
  // plausibly appear elsewhere too -- same defensive habit as with Assign.
  cy.get('button.bg-green-600').contains('Approve').should('be.visible').click();
});

Cypress.Commands.add('approveEscalation', () => {
  cy.openComplaintWithStatus('Awaiting Escalation Approval');
  cy.contains('button', 'Approve Escalation').scrollIntoView().should('be.visible').click();

  // Confirmed single click, no overlay -- just wait for the status to
  // update to reflect it worked.
  cy.contains(/escalated/i, { timeout: 10000 }).should('be.visible');
});

// ============================================================
// Login, cached with cy.session() so repeated calls across tests
// restore the session instantly instead of redoing the UI login.
// ============================================================
Cypress.Commands.add('loginAs', (role) => {
  cy.env(['users']).then(({ users }) => {
    const user = users[role];

    cy.session(role, () => {
      cy.visit('http://173.230.136.155:3012/');
      cy.contains('button, a', /staff login/i).click();
      cy.get('input[type="email"]').type(user.email);
      cy.get('input[type="password"]').type(user.password);
      cy.contains('button', /sign in/i).click();
      cy.url().should('include', '/dashboard');
    });
  });
});
