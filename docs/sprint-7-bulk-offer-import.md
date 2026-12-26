# Sprint 7 — Merchant bulk-offer CSV import (Web)

Tracking issue: #37
Companion API issue: kulha-api#25

## Experience

Add a bulk-import route or panel within the existing merchant offers area. Keep the single-offer workflow intact and use the established API/BFF helpers rather than introducing a parallel networking path.

### Merchant journey

1. Download a CSV template and review the required columns and MAD price units.
2. Select a CSV file and request a side-effect-free preview.
3. Review valid and invalid rows, with errors attached to row and field.
4. Confirm the import explicitly.
5. Follow progress and inspect a final result summary; download or copy failed-row details for correction.

## Integration rules

- Coordinate endpoint paths, request types, response types, preview expiry, and idempotency behavior with kulha-api#25.
- Do not invent an API contract or silently substitute local mock data in production.
- Keep preview state scoped to the current merchant session and discard it on expiry or file replacement.
- Do not persist sensitive session credentials in browser storage.

## Localization and accessibility

- French, Arabic (RTL), and English for every label, helper, validation, error, and result state.
- Keyboard-operable file selection and confirmation; labelled controls and clear focus states.
- Responsive layout, including narrow mobile screens.

## Workstreams

- [ ] Merchant offers entry point and template download
- [ ] Typed preview/commit API client
- [ ] File selection and validation states
- [ ] Preview table and row-level errors
- [ ] Explicit confirmation and idempotent retry behavior
- [ ] Progress and final result summary
- [ ] FR/AR/EN localization and RTL review
- [ ] Component, API-client, and browser tests

## Release gate
No offer is created before explicit confirmation; invalid rows are understandable; retries do not duplicate offers; existing offer create/edit/publish flows remain intact; all locales and responsive breakpoints pass CI.
