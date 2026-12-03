const ODOO_BASE_URL = 'https://erp.axendit.com';

// Odoo's web client occasionally rejects a cancelled background request
// (longpolling/onchange) with "XmlHttpRequestError abort". It is app noise,
// not a test failure, so ignore only that error.
Cypress.on('uncaught:exception', (err) => {
  if (/XmlHttpRequestError|abort/i.test(err.message)) return false;
});

// ---------------------------------------------------------------
// Click the Log In button and retry if nothing seems to happen.
//
// Odoo's submit button can occasionally receive Cypress's click before
// its click handler has fully attached (a timing/hydration gap), in
// which case the first click is silently a no-op. Retrying covers
// that case.
//
// IMPORTANT: this will NOT help if the form is rejecting Cypress's
// click because it's a synthetic (non-trusted) event rather than a
// real user click - a known Cypress limitation, and a common target
// for bot-detection on login forms specifically. If this ends up
// retrying all the way to maxAttempts on every run, that's a strong
// signal it's the trusted-event issue, not a timing issue, and the
// real fix would be logging in a different way (e.g. via an API
// call) rather than more retries.
// ---------------------------------------------------------------
function clickLoginWithRetry(attempt = 1, maxAttempts = 3, waitMs = 10000) {
  cy.log(`Login click attempt ${attempt}/${maxAttempts}`);

  cy.contains('button[type="submit"]', /log in/i)
    .should('be.visible')
    .and('not.be.disabled')
    .click({ force: true });

  // Deliberate hard wait: we're specifically checking whether nothing
  // happened after N seconds, so there's nothing to poll/retry on yet.
  cy.wait(waitMs);

  cy.get('body').then(($body) => {
    const stillOnLoginForm = $body.find('input[name="login"]:visible').length > 0;

    if (stillOnLoginForm) {
      if (attempt < maxAttempts) {
        cy.log(`Still on the login form after ${waitMs}ms — retrying click.`);
        clickLoginWithRetry(attempt + 1, maxAttempts, waitMs);
      } else {
        throw new Error(
          `Login form still visible after ${maxAttempts} click attempts. ` +
          `This suggests the click isn't reaching Odoo's handler at all ` +
          `(possible bot-detection on synthetic click events) rather than ` +
          `a one-off timing glitch — retrying further won't help.`
        );
      }
    } else {
      cy.log('Login form gone — click succeeded.');
    }
  });
}

// ---------------------------------------------------------------
// Odoo Login
// Flow:
// Clear Session → Base URL → Sign In → Login Page
// → Credentials → Log In → Odoo Application
// ---------------------------------------------------------------
Cypress.Commands.add('odooLogin', () => {
  // Log in via POST instead of the UI form. Submitting the form makes the
  // browser wait on the post-login redirect, which errors on this instance
  // ("Oops!") and never fires a load event. The session cookie set by the
  // POST is shared with the browser, so later cy.visit calls are authenticated.
  cy.clearCookies();
  cy.clearLocalStorage();

  cy.env(['users']).then(({ users }) => {
    const { ODOO_USERNAME, ODOO_PASSWORD } = users?.ODOO || {};
    expect(ODOO_USERNAME, 'ODOO username').to.exist;
    expect(ODOO_PASSWORD, 'ODOO password').to.exist;

    cy.request(`${ODOO_BASE_URL}/web/login`).then((resp) => {
      const csrf = /name="csrf_token"[^>]*value="([^"]+)"/.exec(resp.body)?.[1];
      expect(csrf, 'csrf token').to.exist;

      cy.request({
        method: 'POST',
        url: `${ODOO_BASE_URL}/web/login`,
        form: true,
        followRedirect: false,
        log: false,
        body: {
          csrf_token: csrf,
          login: ODOO_USERNAME,
          password: ODOO_PASSWORD,
          redirect: '',
        },
      }).its('status').should('be.oneOf', [302, 303]);
    });
  });
});

// ---------------------------------------------------------------
// [CONFIRMED] Open the sidebar menu (hamburger icon).
// ---------------------------------------------------------------
Cypress.Commands.add('odooOpenAppsMenu', () => {
  // This instance uses a custom sidebar (hamburger #openSidebar), not the
  // stock app-switcher grid icon.
  cy.get('#openSidebar', { timeout: 30000 })
    .should('be.visible')
    .click({ force: true });
});

// ---------------------------------------------------------------
// [CONFIRMED] Go to Timesheets via the app switcher.
// odooLogin() currently leaves us on Odoo's error page rather than a
// clean redirect, so rather than depending on a direct URL resolving
// through that broken flow, we recover the same way you did it by
// hand: open the app switcher and select Timesheets from the dropdown.
//
// timesheetsUrl is still accepted and tried first if you pass one -
// handy if/when the redirect bug gets fixed upstream - but the
// switcher click is what actually gets us there reliably right now.
// ---------------------------------------------------------------
Cypress.Commands.add('odooGoToTimesheets', (timesheetsUrl) => {
  // odooLogin no longer loads a page, so always visit one first.
  if (!timesheetsUrl) {
    cy.visit(`${ODOO_BASE_URL}/web`, { failOnStatusCode: false });
  } else {
    // failOnStatusCode: false - this may land on the error page,
    // which is fine, we recover from that below.
    cy.visit(timesheetsUrl, { failOnStatusCode: false });
  }

  cy.get('body').then(($body) => {
    const alreadyThere =
      $body.find('.o_main_navbar').length > 0 &&
      $body.find('.o_list_view, .o_data_row').length > 0;

    if (!alreadyThere) {
      cy.odooOpenAppsMenu();

      // TODO: confirm this matches the actual dropdown item once you
      // see it fire - if it doesn't match, send me the item's outer
      // HTML the way you did for the switcher icon and I'll tighten
      // this selector.
      cy.contains('a.nav-link[role="menuitem"]', /timesheets/i, {
        timeout: 15000
      })
        .should('be.visible')
        .click({ force: true });
    }
  });

  // This is the real proof that login + navigation worked, whichever
  // path got us here: .o_main_navbar confirms we've landed in the
  // real backend, not stuck on the website's "Oops!" error page.
  cy.get('.o_main_navbar', { timeout: 15000 }).should('be.visible');
  cy.get('.o_list_view, .o_data_row', { timeout: 15000 }).should('exist');
});

// ---------------------------------------------------------------
// Timesheet row commands. [CONFIRMED against the live DOM]
// Clicking Create opens a new editable row as `.o_selected_row`
// (it is NOT the last row). All field commands target that row.
// Date format on this instance is DD/MM/YYYY.
// ---------------------------------------------------------------
const SELECTED_ROW = '.o_data_row.o_selected_row';

Cypress.Commands.add('odooCreateTimesheetRow', () => {
  cy.get('.o_list_button_add', { timeout: 30000 }).should('be.visible').click();
  cy.get(SELECTED_ROW, { timeout: 15000 }).should('be.visible');
});

Cypress.Commands.add('odooSelectDate', (dateString) => {
  cy.get(SELECTED_ROW).find('input[name="date"]').clear().type(`${dateString}{enter}`);
});

// Many2one: type, then pick the matching suggestion from the autocomplete.
// Picking a project triggers an onchange that fills in a default task, so for
// the project we wait for that response before touching the task field.
function pickMany2one(field, text, { waitForOnchange = false } = {}) {
  cy.get(SELECTED_ROW).find(`[name="${field}"] input`).click().clear().type(text);
  if (waitForOnchange) {
    cy.intercept('POST', '**/account.analytic.line/onchange').as('rowOnchange');
  }
  // Exact match (ignoring Odoo's "(hh:mm remaining)" suffix). A substring
  // match is wrong here: e.g. a task "SSL SupportStand Up Meeting" also
  // contains "SSL Support" and is listed first.
  const escaped = text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const exact = new RegExp(`^\\s*${escaped}(\\s*\\(.*remaining\\))?\\s*$`);
  cy.get('.ui-autocomplete:visible', { timeout: 15000 })
    .contains('li a', exact)
    .click();
  if (waitForOnchange) {
    cy.wait('@rowOnchange');
  }
}

Cypress.Commands.add('odooSelectProject', (projectName) =>
  pickMany2one('project_id', projectName, { waitForOnchange: true }));
Cypress.Commands.add('odooSelectTask', (taskName) => {
  pickMany2one('task_id', taskName);
  // Guard against the default task text getting mixed into ours.
  cy.get(SELECTED_ROW).find('[name="task_id"] input').should('have.value', taskName);
});

Cypress.Commands.add('odooEnterDescription', (description) => {
  cy.get(SELECTED_ROW).find('input[name="name"]').scrollIntoView().clear().type(description);
});

Cypress.Commands.add('odooEnterHours', (hours) => {
  cy.get(SELECTED_ROW).find('input[name="unit_amount"]').scrollIntoView().clear().type(String(hours));
});

Cypress.Commands.add('odooSaveRow', () => {
  cy.get('.o_list_button_save').should('be.visible').click();
  // Row leaves edit mode once saved.
  // The ERP can be slow to finish the save and reload the list.
  cy.get(SELECTED_ROW, { timeout: 30000 }).should('not.exist');
});
