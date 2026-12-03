# CYPRESS — Axendit test automation

Cypress 15.20.1 (upgrade to 15.21.0+ to use `cypress tap`). Two systems share this project, its config and its conventions:

1. **Odoo ERP** (https://erp.axendit.com) — automating timesheet entry.
2. **Consumer Protection Portal** — RBAC web app on a local IP/port. Roles: Admin, FOU Head, FOU CPO, Terminal Supervisor, CPO.

## Project layout

- `cypress/support/commands.js` — Portal custom commands (full complaint lifecycle)
- `cypress/support/odoo-commands.js` — Odoo commands (login, row creation, field entry); imported from `cypress/support/e2e.js`
- `cypress/e2e/TimesheetERP/timesheet.cy.js` — Odoo timesheet spec
- `cypress.env.json` — credentials; project root; gitignored

## How we work

- Custom commands are the main abstraction. Specs stay high-level and delegate to commands; new reusable steps become commands.
- RBAC coverage is data-driven from a `rolePermissions` matrix object.
- Use faker.js for randomized test data.
- Work iteratively: run against the live app, diagnose errors in order, fix incrementally.
- Prefer small, targeted edits to existing specs and commands over rewrites. Do not rename or restructure existing commands unless asked.
- No fixed `cy.wait(ms)`. Assert on element state or content instead.

## Credentials and env (important)

- `allowCypressEnv: false` is set, so `Cypress.env()` throws. Use the async `cy.env()` command.
- `cy.env()` only reads top-level keys. Credentials are nested under `users`, so request `users` and destructure:

```js
cy.env(['users']).then(({ users }) => {
  const creds = users.ODOO; // { ODOO_USERNAME, ODOO_PASSWORD }
});
```

- Shape of `users`: `admin`, `fouHead`, `fouCPO`, `terminalSupervisor`, `cpo` each `{ email, password }`; `ODOO` is `{ ODOO_USERNAME, ODOO_PASSWORD }`.
- Never read, print, log or paste the contents of `cypress.env.json`. Never hardcode credentials. Use `{ log: false }` when typing secrets.

## Selectors

- Never invent a selector. If the DOM is unknown, inspect the live app (use `cypress tap` if available) or ask for the element's outerHTML.
- Avoid `nth-child`, `:eq()`, and generated class names.
- Odoo: `[name="field"]` attributes are reliable across versions (`date`, `project_id`, `task_id`, `name`, `unit_amount`).
- Prefer `data-tab` attributes over text matching when visible and hidden elements share the same text.
- Prefer `label[for]` to `#id` chaining over `parents('div').find('input')`.
- A short label that is a substring of a longer one needs an anchored regex, e.g. `^LabelText`.

## Known Cypress gotchas in this codebase

- The `i` flag in CSS attribute selectors is unsupported (jQuery/Sizzle engine).
- `cy.contains()` collapses to a single element permanently. Do not use it to disambiguate duplicate button text.
- `scrollIntoView().click({ force: true })` handles popover and calendar-picker actionability problems.
- `cy.scrollTo()` fails on the portal's fixed `h-screen` layout.
- Widening the viewport breaks the `lg:hidden` hamburger button. It is not a valid workaround for scroll or visibility problems.
- The Terminal dropdown is pre-filled for CPO users. Guard it with a `cy.get('body').then()` existence check and skip it when filled.

## Odoo specifics

- Odoo commands use the absolute `ODOO_BASE_URL`, because `baseUrl` points at the portal.
- Login: the post-login redirect can land on a broken Website page ("Oops! Something went wrong"). Do not assert on the landing page. Assert the login form is gone (`input[name="login"]` should not exist), then navigate explicitly with `odooGoToTimesheets()`.
- Project and Task are relational autocomplete fields, not `<select>`. Click, wait for options, click the match, assert the displayed value.

## Verify, don't guess

- Cypress 15 has APIs newer than most training data (e.g. `cy.env()`). Check usage against the official docs (cypress-docs skill) rather than from memory.
- `cypress tap` needs Cypress 15.21.0+, a running `cypress open`, and a Chromium-family browser (Edge is fine). Run from the project root, keep one run in flight at a time, and `pin --clear` after inspecting a snapshot.

## Open items (prune as they are resolved)

- Odoo: hamburger menu, Timesheets URL/menu item, and date picker selectors are still stubs. Confirm from the live DOM.
- Portal: "Submit for Approval" and "Escalate" are not found as `:visible` after `sendMessage()` scrolls the inner content panel.
