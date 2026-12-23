# Campus Event Centralizer - AWS CloudOps Platform

[![CI](https://github.com/its-jani/college-event-platform/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/its-jani/college-event-platform/actions/workflows/ci.yml)

A production-grade, three-tier cloud architecture hosting a centralized event dashboard for college clubs. Built with the PERN stack and fully provisioned on AWS using Terraform (IaC) and GitHub Actions (CI/CD).

## Architecture

- **Frontend:** React (Hosted on Amazon S3 + CloudFront CDN)
- **Backend:** Node.js / Express API (Docker container on Amazon EC2)
- **Database:** Managed PostgreSQL (Amazon RDS)
- **Infrastructure as Code:** Terraform
- **CI/CD Pipeline:** GitHub Actions

### Topology

The static and dynamic tiers are decoupled: the React bundle is served as objects, not from a server, while only the API and database consume compute.

```text
[ User Browser ]
       │
       ├───► [ CloudFront + S3 ] ──────► Static React Frontend
       │
       └───► [ EC2 Instance / Docker ] ──► Express API Engine
                     │
                     └───► [ RDS PostgreSQL ] ──► Private Database
```

## Security & Operations

- Strict Security Group isolation (RDS isolated in private subnets).
- Ephemeral environment strategy using `terraform destroy` for zero-cost teardowns during development.
- No secrets, `.env` files, AWS keys or Terraform state are committed — enforced by `.gitignore`.

## Repository Layout

```text
college-event-platform/
├── frontend/           # React code & S3 configuration
├── backend/            # Express.js API & Dockerfile
├── terraform/          # IaC (.tf files) for AWS resources
├── .github/workflows/  # CI/CD pipeline definitions
└── .gitignore          # Security guardrail
```

## Local Development (Zero Cost)

Run the full app on your machine with no AWS account required.

**Prerequisites:** Node.js 18+ and PostgreSQL 14+ running locally.

1. Create the database (the backend auto-creates the `events` table on startup):

   ```bash
   createdb college_events
   ```

2. Start the Express API:

   ```bash
   cd backend
   npm install
   cp .env.example .env   # adjust DB credentials if needed
   npm run dev
   ```

   The API listens on `http://localhost:5000`; `GET /health` verifies database connectivity.

3. Start the React frontend in a new terminal:

   ```bash
   cd frontend
   npm install
   npm start
   ```

   The frontend runs on `http://localhost:3000` and calls `http://localhost:5000` by default (override with `REACT_APP_API_URL`).

## Deploy to Your Own AWS Account (BYOC)

The repository contains no account-specific identifiers. Bring your own AWS account, credentials, and state bucket.

**Prerequisites:** AWS CLI configured (`aws configure` or SSO), Terraform >= 1.5, and an SSH public key at `~/.ssh/id_ed25519.pub` (override with `-var="ssh_public_key_path=..."`).

1. **Bootstrap remote state** (creates the S3 state bucket and DynamoDB lock table):

   ```bash
   cd terraform/bootstrap
   terraform init
   terraform apply
   ```

   Note the `state_bucket_name`, `dynamodb_table_name`, and `aws_region` outputs.

2. **Configure the S3 backend:**

   ```bash
   cd ..
   cp backend.hcl.example backend.hcl
   ```

   Set `bucket`, `dynamodb_table`, and `region` in `backend.hcl` to the bootstrap outputs. `terraform/backend.hcl` is gitignored, so your real bucket and lock-table names stay local.

3. **Deploy the infrastructure:**

   ```bash
   terraform init -backend-config=backend.hcl
   terraform apply
   ```

   Inspect the deployed endpoints with `terraform output`.

4. **Tear down (zero ongoing cost):**

   ```bash
   terraform destroy
   ```

   After the core stack is destroyed, you can also remove the state bucket and lock table:

   ```bash
   cd bootstrap && terraform destroy
   ```

## CI/CD (GitHub Actions)

- `ci.yml` is green on `main` and runs on every push and pull request: frontend tests and production build, backend smoke tests (`node --test`), `terraform fmt -check`, `terraform validate` (core + bootstrap), and `tflint` (core + bootstrap). It needs no AWS credentials.
- `deploy.yml` is manual (`workflow_dispatch`) with `plan`, `apply`, and `destroy` actions. `apply` also builds the frontend against the EC2 API URL, syncs it to S3, and invalidates CloudFront. It runs only when these repository settings are configured; otherwise it exits with a notice:
  - Secrets: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`
  - Variables: `AWS_REGION`, `TF_STATE_BUCKET`, `TF_LOCK_TABLE`
