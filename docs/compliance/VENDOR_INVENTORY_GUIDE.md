# Supplier inventory: guide

Version 1.0, first issue. 24 December 2026. Self-assessed by the person who built the system, with AI help. Not independent.

The inventory is [VENDOR_INVENTORY.csv](VENDOR_INVENTORY.csv). It lists 27 suppliers and connected services found in code or configuration at commit `0a5ac22`.

## What the check covered

On 24 December 2026 a script opened 15 public assurance pages and searched them for report names. **This is not a supplier review.** No report was read, and a page can mention a standard without covering the service used here.

## What it did not cover

- No supplier account was opened, so plans, regions, retention settings and signed terms are unknown.
- For 6 suppliers, code is present but current use was not checked.
- Developer tools that only see public code are left out.
- A few connectors with settings but no supplier call in the search are left out: Slack, HubSpot, Calendly, Airtable, Asana, Linear and similar.

## To finish a review

1. The founder confirms the account exists, its plan and its region.
2. Someone reads the assurance report and checks that it covers the service used.
3. Record who reviewed it, the date, and any action.

Start with the suppliers that receive the most sensitive data: Supabase, Groq and Resend.
