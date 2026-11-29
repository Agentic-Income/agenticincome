# Security policy - AgenticIncome

This repository is the canonical source for `agenticincome.ai`. It also carries the site's MCP surfaces, edge routes, and CI workflows. The organization policy lives in [`Agentic-Income/.github/SECURITY.md`](https://github.com/Agentic-Income/.github/blob/main/SECURITY.md); this file applies it to this repository.

## Supported versions

Security fixes land on `main` and are tagged as releases. Only the latest released tag and `main` are supported. There is no long-term support branch.

| Version | Supported |
| ------- | --------- |
| `main` (latest) | Yes |
| Latest `v0.*` tag | Yes |
| Older tags | No |

## Secret hygiene

- Never commit API keys, tokens, private keys, or `.env` files to this repository or any other repository in **Agentic-Income**.
- Use `.env.example` for placeholders. Real values live in the deployment platform's environment settings.
- Secret scanning and secret scanning push protection are **not enabled** on this repository, so nothing blocks a secret at the point of push. A committed secret is treated as compromised the moment it is pushed: rotate it first, assuming it is already leaked, then ask a maintainer to clean history. Never rely on review to catch one.

## Reporting a vulnerability

Report suspected vulnerabilities privately through GitHub Security Advisories on this repository:

**https://github.com/frankxai/agenticincome/security/advisories/new**

Do not open a public issue for a suspected vulnerability. Include the affected route, tool, or workflow, the steps to reproduce, the impact you believe it has, and any evidence that is safe to share.

If the report also concerns conduct rather than a vulnerability, say so in the advisory and see [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).

## What is in scope

- Public routes and pages served from this repository.
- API routes and MCP endpoints, including tool inputs and returned data.
- GitHub Actions workflows, pinned actions, and repository permissions.
- Dependency and supply-chain issues that affect the built site.
- Leaked credentials, tokens, or environment values.

## What is not in scope

- Findings that require access to a contributor's own machine or account.
- Reports about third-party services we link to. Report those to the vendor.
- Missing hardening headers or best-practice suggestions with no demonstrated impact. Open a normal issue instead.
- Automated scanner output with no reproduction.

## What to expect

Reports are handled on a best-effort basis by the maintainers. There is no paid bounty and no guaranteed response time or fix deadline. We will confirm receipt through the advisory, ask for what we need, and tell you when a fix is merged and released. Please give us a reasonable window before public disclosure; coordinated disclosure is welcome and credited on request.

## Hardening in this repository

- Dependabot keeps GitHub Actions and development dependencies current.
- `Dependency audit` (`pnpm audit --audit-level high`) fails the build on high or critical advisories.
- CodeQL and OpenSSF Scorecard run on `main`; findings appear in Security → Code scanning.
- Workflows declare least-privilege `permissions` and pin third-party actions.
- Production promotion, checkout activation, and domain changes remain human-gated.
