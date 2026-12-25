# Verifying the published SDK packages

`@cline/shared`, `@cline/llms`, `@cline/agents`, `@cline/core`, `@cline/sdk`, and
`@cline/ui` are published to npm from this repository by
`.github/workflows/sdk-publish.yml`. This document describes the guarantees the
publish pipeline enforces and how to verify a published release yourself.

No process can prove the absence of a backdoor. What it can do is make the chain
from source commit to installed tarball auditable and tamper-evident. The
sections below are the evidence you can check, in increasing order of effort.

## 1. Provenance and registry signatures

Releases are published from GitHub Actions with npm trusted publishing (OIDC)
and `NPM_CONFIG_PROVENANCE=true`, and a publish cannot start until a reviewer
approves the `PublishNPM` environment. No long-lived npm token is involved on
that path. Each tarball published by the workflow therefore carries a Sigstore
attestation binding it to the repository, the workflow file, the commit that
built it, and the runner that ran the build.

`bun release sdk` and the manual publish steps in [CONTRIBUTING.md](./CONTRIBUTING.md)
publish from a developer machine and do not create provenance attestations, so a
published version without a verified attestation did not come from the workflow.

Verify the signatures and attestations for what you installed:

```sh
mkdir -p /tmp/cline-verify && cd /tmp/cline-verify
npm init -y >/dev/null
npm install --ignore-scripts @cline/core@latest
npm audit signatures
```

The output reports how many packages have verified registry signatures and how
many have verified attestations. Every `@cline/*` package should be covered;
`--ignore-scripts` keeps the verification from executing any package code.

Inspect the registry metadata directly:

```sh
npm view @cline/core@latest dist.integrity dist.signatures dist.attestations
```

`dist.integrity` is the sha512 digest of the published tarball and
`dist.attestations.url` points at the attestation bundle.

## 2. What a tarball is allowed to contain

`sdk/scripts/check-publish.ts` packs every published package and fails before
anything is uploaded unless:

- the packaged `package.json` defines no `preinstall`, `install`, or
  `postinstall` script, so installing a package never executes package code
- no packaged dependency resolves outside the npm registry — no `file:`, `link:`,
  `workspace:`, `git+`, `git:`, `github:`, or `http(s):` specifiers
- the tarball contains no `package/node_modules/` entries, so no unaudited
  vendored code can be shipped
- packaged workspace dependency versions match the packed versions exactly
- packaged export maps contain no `development` condition, so consumers always
  resolve the built `dist/` files
- every tarball installs and imports in an isolated directory

The same script runs locally through `bun run check` and in `sdk-test.yml`, so a
change that would break these invariants fails before it reaches `main`.

Check any published version yourself:

```sh
npm pack @cline/core@0.2.3
tar -tzf cline-core-0.2.3.tgz
tar -xOf cline-core-0.2.3.tgz package/package.json | jq '{scripts, dependencies}'
```

The tarball should contain only the package's declared `files` (for the SDK
packages: `dist/`, `package.json`, `README.md`, `LICENSE`) with no install
scripts and no `node_modules/` entries.

## 3. Rebuilding from source

Rebuild the release from its tag and compare it with the published tarball:

```sh
git clone https://github.com/cline/cline.git
cd cline
git checkout sdk/core/v0.2.3      # release tag for the version you are checking
bun install --frozen-lockfile
bun run build:sdk
cd sdk/packages/core && bun pm pack --destination /tmp/cline-rebuild
```

Then compare the file lists and the extracted contents:

```sh
mkdir -p /tmp/published /tmp/rebuilt
tar -xzf cline-core-0.2.3.tgz -C /tmp/published
tar -xzf /tmp/cline-rebuild/cline-core-0.2.3.tgz -C /tmp/rebuilt
diff <(cd /tmp/published && find . -type f | sort) <(cd /tmp/rebuilt && find . -type f | sort)
diff -r /tmp/published /tmp/rebuilt
```

The two tarballs are not byte-identical across machines because tar records
mtimes and file order, so compare extracted contents instead of the tarball
hash. Expect the runtime JavaScript in `dist/` to match the tag; a difference in
code that shipped means the published tarball was not built from that commit.

## 4. Continuous checks

- `.github/workflows/sdk-security.yml` runs `bun audit --audit-level=high`
  against the committed `bun.lock` (weekly and on lockfile/manifest changes) and,
  on a schedule, installs the published packages in a scratch project and runs
  `npm audit signatures` against the registry.
- `.github/workflows/sdk-publish.yml` runs the tests, then `check-publish.ts`,
  then publishes in dependency order with provenance.
- `overrides` in the root `package.json` pin transitive dependencies with known
  advisories, and `patchedDependencies` records every dependency patch in
  `patches/`.
- `trustedDependencies` in the root `package.json` limits which dependencies may
  run install scripts during development.

## 5. Reporting a problem

Report suspected vulnerabilities or a mismatch between a published tarball and
this repository through GitHub Security Advisories, as described in the
repository [SECURITY.md](../SECURITY.md).

## 6. Limits

- These measures show that a tarball was built by this repository's workflow
  from a given tag and that its contents obey the publish rules. They do not
  prove the absence of a deliberately introduced bug in reviewed source code.
- Builds are reproducible in practice but not bit-for-bit, so verification
  compares extracted contents rather than tarball digests.
- There is no independent third-party security audit of the published packages.
