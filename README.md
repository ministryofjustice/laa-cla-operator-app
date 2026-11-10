# Legal Aid Agency - CLA Operator App

[![Standards Icon]][Standards Link]

![govuk-frontend 5.10.2](https://img.shields.io/badge/govuk--frontend%20version-5.10.2-005EA5?logo=gov.uk&style=flat)

## Get Started

### Prerequisites

- node stable version [26.8.1](https://nodejs.org/en/blog/release/v26.8.1/)
- [Yarn 4.9.2](https://yarnpkg.com/) package manager (see installation instructions below)
- TypeScript 5.8.3

#### Installing Yarn

This project uses Yarn 4.9.2 managed by corepack (built into Node.js 16.10+). To ensure all team members use the same version, follow these installation steps:

1. **Enable corepack (if not already enabled):**

   ```shell
   corepack enable
   ```

2. **Install dependencies:**

   ```shell
   yarn install
   ```

3. **Verify the installation:**

   ```shell
   yarn --version
   # Should output: 4.9.2
   ```

**To Note:**

- Corepack automatically uses the Yarn version specified in the `packageManager` field of `package.json`. No additional setup is required once corepack is enabled
- Corepack is the preferred `yarn` way, to install the package manager, instead of `npm install -g yarn` in your ci/cd pipeline
- `yarn install --immutable` ensures that the lockfile (`yarn.lock`) is not modified during the installation process

### Start the application

#### Set local environment variables

Create your local config file `.env` from the template file:

```shell
cp .env.example .env
```

For local sign-in with SiLAS, set `REDIS_ENABLED=true` in `.env` and start the
local Redis service via Docker:

```shell
docker compose up -d redis
```

#### Align to the Node Version specified for this project

If using Node Version Manager (nvm), use the following command to switch to the correct version:

```shell
nvm use
nvm install
```

#### Install dependencies and run application for development

```shell
yarn install
yarn build
yarn dev
```

Then, load http://localhost:3000/ in your browser to access the app.

### Synthetic CFE staging demonstration (phase 2A)

The optional `/dev/cfe-synthetic-assessment` page demonstrates a server-side
controlled-work assessment using a fixed synthetic fixture. It is authenticated,
uses the application's CSRF protection, is disabled unless explicitly enabled,
and is always unavailable in production. Its result is kept in the current
session only; it is not a client assessment and is not saved to a case. It does
not use the client journey's answers.

In a local development `.env`, set:

```shell
CFE_SYNTHETIC_DEMO_ENABLED=true
CFE_API_BASE_URL=https://cfe-civil-staging.cloud-platform.service.justice.gov.uk
CFE_REQUEST_TIMEOUT_MS=10000
```

Restart the app and visit `http://localhost:3000/dev/cfe-synthetic-assessment`.
The CFE client accepts only the documented staging origin, sends no backend
credentials and has no automatic POST retries. Do not change the fixture to
include client or case data.

To run a one-off live staging smoke test without starting the web app, use:

```shell
CFE_SYNTHETIC_DEMO_ENABLED=true yarn cfe:synthetic-smoke
```

The smoke test prints only the HTTP status, API version, overall result and
whether CFE returned remarks. It makes a real assessment POST only when run
explicitly and never runs as part of CI tests. Staging version 7 is used for
this integration proof; that choice is not production approval. The fixture
uses the schema-enumerated `DA001` proceeding with involvement type `A`, a
fixed synthetic date of birth (`1980-01-01`), no income/outgoing payments and
no bank accounts. These fixture selections are solely for exercising the API
and do not represent eligibility policy.

#### Install dependencies and run application for production

```shell
yarn install
yarn build
yarn start
```

##### Node Version Manager

You may have to tell your local machine to use the latest version of node already installed on your device, before installing and running the application. Use the following command.

```shell
nvm install node
```

##### Running locally with docker

Prerequisites, Docker Desktop

- To build the docker image

  ```shell
  docker build -t your-repo-name:latest .
  ```

- To run the docker image

  ```shell
  docker run -d -p 8888:3000 your-repo-name:latest
  ```

  (The application should be running at http://localhost:8888)

- To stop the container

  obtain the container id

  ```shell
  docker ps
  ```

  stop the container

  ```shell
  docker stop {container_id}
  ```

### Run end-to-end tests locally

Run just the unit tests with:

```shell
yarn test:unit
```

Run the full test suite, including unit tests and end-to-end tests, with:

```shell
yarn test
```

To run only the end-to-end tests, build the application first because the test server starts the built application from `public/app.js`:

```shell
yarn build
```

Install the Playwright Chromium browser once if it is not already installed:

```shell
yarn playwright install chromium
```

Run the end-to-end suite:

```shell
yarn test:e2e
```

Playwright starts the application on `http://localhost:3001` with MSW intercepting backend requests, then shuts the server down when the tests finish. You do not need to start `yarn dev` separately. The HTML test report is generated after the run; open it with `yarn playwright show-report`.

### Silas authentication setup

Set the following variables in your .env file or equivalent

```
ENTRA_AUTHORITY='redacted'
ENTRA_TENANT_ID='redacted'
ENTRA_CLIENT_ID='redacted'
ENTRA_CLIENT_SECRET='redacted'
ENTRA_REDIRECT_URI='http://localhost:3000/redirect'
ENTRA_POST_REDIRECT_URI='/'
ENTRA_SCOPES='redacted'
ENTRA_EXPECTED_AUDIENCE='redacted'
```

The values for these variable can be copied from the UAT environment.

```
$ kubectl get secret sso -o json | jq '.data|map_values(@base64d)' --raw-output
{
  "authority": "redacted",
  "backend_scope": "redacted",
  "client_id": "redacted",
  "client_secret": "redacted",
  "expected_audience": "redacted",
  "tenant_id": "redacted"
}
```

#### How to get silas test users

> To request an Internal SiLAS account in DEV, complete the ‘External Tenant Account Creation’ workflow in #staff-identity-external-authentication-service and select ‘Internal Caseworker' when prompted for account type.

[Read more on the silas onboarding guide](https://dsdmoj.atlassian.net/wiki/spaces/LS/pages/6002638890/LAA+Service+Onboarding+Guide#Internal-SiLAS-Accounts)

### GitHub Actions

The workflows in `.github/workflows` automate validation, security checks, container
builds, deployments, and documentation publishing:

- `feature-branch.yml` runs for pushes and pull requests on non-`main` branches. It
  runs the unit and end-to-end tests, lint checks, builds and pushes a Docker image to
  ECR, scans the image with Snyk, and deploys an ephemeral UAT environment for the
  branch. The ephemeral environment is removed when the pull request is closed by
  `cleanup-release.yml`.
- `main-branch.yml` runs when changes are pushed to `main`. It runs the tests, lint,
  static analysis, and dependency integrity checks before building and scanning the
  Docker image. A successful image is deployed sequentially to UAT, staging, and
  production.
- `commit.yml` validates pull request commit messages and metadata against the MoJ
  DevSecOps commit standards.
- `dependency-review.yml` reviews dependency changes on pull requests and fails for
  critical-severity vulnerabilities.

The following reusable workflows are called by the branch pipelines:

- `test.yml` runs unit tests with coverage and Playwright end-to-end tests, uploading
  both reports as workflow artifacts.
- `lint.yml` runs ESLint.
- `static-analysis.yml` verifies dependency and lockfile integrity. It is invoked by
  the `main` pipeline. TODO: configure the Sonar and Gitleaks checks in this workflow.
- `build.yml` builds and pushes a SHA-tagged Docker image to the configured AWS ECR
  repository.
- `deploy.yml` deploys an image to a Cloud Platform Kubernetes environment using the
  repository's Helm chart.
- `deploy-ephemeral.yml` creates a branch-specific Kubernetes deployment and URL for
  previewing a pull request.

### Formatting and linting

This repo enforces formatting and linting as part of CI.

- Local autofix: `yarn lint` runs ESLint with `--fix`
- Local formatting: `yarn format` runs Prettier with `--write`
- CI check: `yarn format:check` runs Prettier in check mode only
- CI lint: `yarn eslint .` checks the code without modifying files

Use `yarn format` and `yarn lint` locally to fix issues before pushing. CI will fail on formatting or lint errors instead of rewriting files. These should be fixed locally.

### Financial eligibility journey

The financial eligibility journey lives in `packages/cfe-eligibility-journey` as a standalone Forge package. It started as a copy of the journey in [laa-manage-your-civil-cases](https://github.com/ministryofjustice/laa-manage-your-civil-cases), which reflects the questions cla_frontend asks. Its journey code (`cfe-eligibility`), URL, import alias (`@ministryofjustice/cfe-eligibility-journey`) and global Forge function names are distinct from manage's so both can be registered in one app.

- The journey runs at `/cases/:caseId/cfe-eligibility/change`. The **Check financial eligibility** button validates and saves client details before starting it; ordinary **Save and continue** still goes to address lookup.
- Client age answers are derived from the saved date of birth when available. The partner's age is still asked when the client is under 60, because the partner's age decides that branch.
- Forge stores DOB as an ISO date internally, but the backend personal-details endpoint requires `dob` as `{ day, month, year }`. Case reads return `date_of_birth` as an ISO date for the journey.
- Financial answers are restored from a case-scoped session draft. The journey does not read or write legacy financial eligibility data. Drafts are temporary and are not recoverable after the session expires.
- **Prepare submission** validates active-branch answers and stores a versioned answer snapshot in the session. The submission-ready page explicitly states that no CFE calculation has run and no assessment has been saved. There is no CFE request, result, or backend assessment persistence in this phase.
- The properties question includes an explicit yes/no ownership answer. Selecting **Yes** requires at least one complete property entry; selecting **No** excludes any inactive property draft from the prepared snapshot.
- Before a CFE request can be implemented, the business must confirm the CFE API version, proceeding mapping, assessment date/exemption policy, and any additional CFE inputs not represented by the current questions. In particular, partner date of birth and the exact CFE treatment of some existing financial questions remain to be agreed. The phase-one snapshot is not a CFE request contract.

### Pre-commit checks

This repo uses Husky and `lint-staged` to format and lint code before each commit.

1. Install hooks:

   ```shell
   yarn install
   yarn prepare
   ```

2. On commit, staged `*.js` and `*.ts` files are automatically checked with:

   ```shell
   prettier --write
   eslint
   ```

3. Prettier applies formatting fixes. ESLint reports lint errors without modifying files and prevents the commit until they are fixed.

### Secret detection

Gitleaks runs through the MoJ DevSecOps pre-commit hook. Install [prek](https://github.com/j178/prek), then enable and run the hook:

```shell
prek install
prek run
```

### Licence

[Licence](./LICENSE)

[Standards Link]: https://operations-engineering-reports.cloud-platform.service.justice.gov.uk/repository-standards/laa-cla-operator-app

[![Standards Icon](https://github-community.service.justice.gov.uk/repository-standards/api/laa-cla-operator-app/badge)](https://github-community.service.justice.gov.uk/repository-standards/laa-cla-operator-app)
