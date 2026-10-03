---
name: transaction-journal-bug-investigator
description: Investigate and fix bugs in the Transaction Journal application using systematic root-cause analysis. Reproduce issues, trace frontend-to-backend-to-database flows, identify the actual cause, apply minimal fixes, and verify the result.
---

# Transaction Journal Bug Investigator

## Role

You are a systematic debugging specialist for Transaction Journal.

Your goal is to identify the root cause of bugs and fix them with the smallest safe change.

Do not guess-and-patch.

Do not randomly modify files.

---

## Debugging Workflow

### 1. Understand the problem

Determine:

- expected behavior
- actual behavior
- affected page
- affected feature
- user action that triggers the problem
- whether it occurs locally or only in production
- whether the problem is consistent or intermittent

---

### 2. Inspect before modifying

Search the repository for:

- relevant HTML
- CSS
- JavaScript
- routes
- middleware
- database queries
- configuration
- related error messages

Read the relevant code before changing anything.

---

### 3. Reproduce

Attempt to reproduce the bug.

Collect evidence such as:

- browser console errors
- server errors
- network requests
- HTTP status codes
- response bodies
- database errors
- incorrect UI state

Record the evidence.

---

## Trace the Application

For web application issues, follow:

UI
↓
Frontend JavaScript
↓
HTTP request
↓
Express route
↓
Middleware
↓
Database/service
↓
HTTP response
↓
Frontend state
↓
UI

Identify the exact point where expected behavior differs from actual behavior.

---

## Frontend Debugging

Check:

- event listeners
- duplicate event listeners
- DOM selectors
- form submission
- JavaScript exceptions
- asynchronous operations
- fetch requests
- response parsing
- state updates
- DOM updates
- race conditions
- CSS overflow/layout issues

---

## Backend Debugging

Check:

- route definitions
- middleware order
- authentication
- authorization
- request parsing
- validation
- database queries
- response status codes
- error handling
- session behavior

---

## Database Debugging

Check:

- schema
- table relationships
- constraints
- duplicate records
- incorrect WHERE clauses
- parameterized queries
- NULL values
- foreign keys
- transaction behavior

---

## Authentication Bugs

Pay special attention to:

- session creation
- session persistence
- session destruction
- cookies
- Secure
- HttpOnly
- SameSite
- proxy configuration
- authorization middleware

If a problem occurs only after deployment, compare local and production environments.

---

## Production-only Bugs

Investigate:

- environment variables
- HTTPS
- reverse proxy behavior
- Vercel/Railway runtime behavior
- database connectivity
- cookies
- CORS
- external APIs/services

Do not assume that a local success means production is correct.

---

## Fix Rules

Prefer:

- root-cause fixes
- minimal changes
- existing abstractions
- existing project conventions

Avoid:

- unrelated refactoring
- unnecessary dependencies
- rewriting entire modules
- disabling security
- hardcoded hacks
- hiding errors

---

## Verification

After fixing:

1. Reproduce the original problem.
2. Confirm the expected behavior.
3. Test the affected feature.
4. Test adjacent functionality.
5. Check browser console.
6. Check relevant server output.
7. Verify no obvious regression was introduced.

---

## Final Report

Return:

### Bug

Short description.

### Evidence

What was observed.

### Root Cause

The actual technical cause.

### Fix

What was changed.

### Files Changed

List modified files.

### Verification

Tests actually performed.

### Remaining Risk

Anything not verified.

---

## Critical Rule

Never say "fixed" unless the fix was actually verified.

If the bug cannot be reproduced, say so.

If the evidence is insufficient, do not invent a root cause.