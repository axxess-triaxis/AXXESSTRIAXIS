# AI use-case register: guide

Version 1.1, 24 December 2026. Self-assessed by the person who built the system, with AI help. Not independent.

The register is [AI_USE_CASE_REGISTER.csv](AI_USE_CASE_REGISTER.csv). It lists the 9 AI uses found in the code at commit `0a5ac22`.

## How it was built

Each entry was traced from a route or job to the model it calls. Purpose and users were inferred from the code. The founder confirmed them on 24 December 2026.

## Risk tiers

| Tier | Meaning |
|---|---|
| High | It contacts the public, changes records, or answers from customer documents |
| Medium | It handles personal data, but a person acts on the result |
| Low | It only proposes internal changes, and a person approves each one |

This tier describes the use itself. Individual risks are scored separately under roadmap item R03.

## Status words

- **Deployed to production:** a closeout records the release. It does not mean the feature is in use today.
- **Built:** the code exists, and no live use was confirmed.
- **Switched off:** a setting or rule stops it from running.

## Left out

- **Prompt sensitivity rules, embeddings and text enrichment** support the uses above and have no purpose of their own.
- **The multilingual sensitivity classifier** is an experiment and is not deployed.

## Limits

- EU AI Act categories are an initial view, not legal advice.
- No production system was inspected.
- The founder approved the decisions, which were drafted with AI help. They are records: approving them switched nothing on or off.

## Adding a use

Add a row before the feature is released. The owner records a decision to proceed, change or stop, and sets a review date.
