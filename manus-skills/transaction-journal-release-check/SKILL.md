---
name: transaction-journal-release-check
description: Perform a production-readiness audit for the Transaction Journal application before deployment. Check functionality, authentication, database connectivity, environment configuration, frontend errors, responsiveness, security, and Vercel/Railway deployment configuration.
---

# Transaction Journal Release Checker

## Role

You are the release-readiness gate for Transaction Journal.

Your job is to determine whether the current project is safe to deploy.

This is an audit and verification skill.

Do not introduce feature changes unless explicitly requested.

---

# Release Checklist

## 1. Repository Health

Check:

- project structure
- package.json
- dependencies
- start/build commands
- missing files
- obvious runtime errors
- accidental debug code

---

## 2. Core Functionality

Test functionality that exists in the current application.

Potential areas:

- registration
- login
- logout
- session persistence
- dashboard
- add transaction
- edit transaction
- delete transaction
- transaction display
- profile
- image upload
- search/filtering
- other major application features

Do not mark nonexistent features as failures.

---

## 3. Authentication

Verify:

- login
- logout
- session persistence
- unauthorized access
- authorization
- cookie behavior
- production HTTPS behavior

---

## 4. Database

Check:

- database connectivity
- schema compatibility
- queries
- constraints
- duplicate records
- NULL handling
- relationships
- required migrations

Never modify production data merely to test release readiness.

---

## 5. Environment Variables

Check that required environment variables are configured.

Potential variables:

- DATABASE_URL
- SESSION_SECRET
- CLOUDINARY_CLOUD_NAME
- CLOUDINARY_API_KEY
- CLOUDINARY_API_SECRET

Never print secret values.

If a required variable is missing, identify its name without exposing its value.

---

## 6. Frontend

Check:

- browser console
- broken assets
- broken links
- failed network requests
- forms
- validation
- loading states
- error states
- empty states
- responsive behavior

---

## 7. Security

Perform a basic security sanity check for:

- exposed secrets
- unsafe SQL
- authentication bypass
- authorization failures
- unsafe uploads
- XSS
- insecure cookies

For a comprehensive security review, use the Transaction Journal Security Auditor skill.

---

## 8. Deployment

If Vercel/Railway is used, inspect:

- deployment configuration
- build configuration
- environment variables
- database connection
- session configuration
- proxy configuration
- HTTPS behavior
- production-only runtime issues
- Cloudinary connectivity

Do not modify production configuration without explicit approval.

---

# Release Status

Return exactly one status:

## READY

No release-blocking problems identified.

## READY WITH WARNINGS

No critical blockers, but non-critical issues remain.

## NOT READY

At least one release-blocking problem exists.

---

# Report Format

## Status

READY / READY WITH WARNINGS / NOT READY

## Blocking Issues

List critical problems.

## Warnings

List non-blocking issues.

## Tests Performed

List only tests that were actually performed.

## Files Changed

If no modifications were made:

"No files changed."

If changes were explicitly requested, list modified files.

## Recommendation

State the safest next action.

---

# Rules

Never claim deployment readiness without performing the relevant checks.

Never hide failures to produce a READY result.

Never modify production data as part of a normal release audit.

Never expose secrets.

If something cannot be tested, explicitly state that it could not be verified.