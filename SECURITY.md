# Security Policy

## Project status

As of 2026-12-16, Cline is in maintenance mode following Cline Bot Inc.'s [acquisition by Replit](https://cline.bot/announcement). The repository remains public and available, but it is no longer under active development, and security fixes are no longer guaranteed.

## Supported Versions

No version of Cline is actively supported. We may release fixes for serious issues at our discretion, but we make no commitment to patch, respond within any timeframe, or backport to older releases.

## Reporting a Vulnerability

Our Bugcrowd Vulnerability Disclosure Program closed on 2026-12-16 and no longer accepts submissions. There is no bug bounty for this project.

If you believe you have found a serious vulnerability, you may report it via the project's GitHub Security Advisories function. Reports are reviewed on a best-effort basis, and we may not respond or issue a fix.

Reports submitted through Bugcrowd before 2026-12-15 will be communicated with individually.

## Verifying published packages

The SDK packages published to npm (`@cline/shared`, `@cline/llms`,
`@cline/agents`, `@cline/core`, `@cline/sdk`, `@cline/ui`) are normally built and
published from this repository by `.github/workflows/sdk-publish.yml`, which uses
npm trusted publishing (OIDC) with provenance attestations and a reviewer-approved
`PublishNPM` environment.

To check a package you installed, verify its registry signature and provenance
attestation (`npm audit signatures`), inspect the tarball contents, or rebuild it
from the matching release tag. The full procedure, and the rules enforced on
every publish (no install scripts, no bundled `node_modules`, registry-only
dependencies), are documented in [`sdk/SECURITY.md`](sdk/SECURITY.md).

## Thank you

To everyone who reported issues, wrote patches, and helped keep Cline users safe over the life of this project: thank you.

