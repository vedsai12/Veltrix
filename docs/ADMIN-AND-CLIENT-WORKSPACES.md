# Veltrix Administration and Client Workspaces

## Super Admin bootstrap

1. Create and sign in to the Veltrix account that will own the platform.
2. In Vercel, open the **veltrix** project and go to **Settings → Environment Variables**.
3. Add `VELTRIX_SUPER_ADMIN_USER_ID` with the unique user ID of that existing account.
4. Select **Production** as the environment (add Preview separately only when intentionally testing against a separate Preview database).
5. Redeploy the reviewed production build. On database initialization, the matching existing account is promoted to `super_admin`.
6. Sign out and sign back in. The **Admin** navigation item should appear.

To obtain the ID, sign in to the live site in your browser, then open `https://veltrix-product.vercel.app/api/auth/session` in another tab and copy the `user.id` value from the JSON response. Use only the ID from an account you control.

## Client workspaces

- Each self-registered account receives a private organization workspace.
- Saved competitor profiles, research reports, and competitor snapshots are scoped by organization.
- A workspace owner or admin can open **Team management** and create a single-use invitation link for an email address.
- Invitation links expire after seven days and are bound to the invited email address.
- Send the generated link to that person yourself. The current build generates invitation links but does not send email because no outbound email provider is configured.
- A new user can create an account from the invite link. An existing user can sign in from that link to join the invited organization.

## Super Admin controls

- View account and workspace totals.
- Search user accounts and client workspaces.
- Edit non-admin account names and email addresses.
- Suspend and restore non-admin accounts. Suspension deletes their active sessions.
- Delete non-admin accounts. If the account is the last workspace member, the workspace and its tenant-owned data are deleted. If other members remain, the workspace is retained and ownership is transferred when necessary.
- Rename client workspaces.

Super Admin identity is protected from the account edit, suspend, and delete controls.

## Administrative audit history

- The Administration screen includes a Super Admin-only **Audit log** tab showing the latest 100 recorded events.
- Events include account edits, suspensions, restorations, deletions, workspace renames, invitation creation/acceptance, and workspace-member removal.
- Each event records the actor, action, target identifiers, workspace identifier when applicable, timestamp, and limited metadata such as changed field names or resulting status.
- Passwords, session tokens, invitation tokens, API keys, and secret values are never included in audit metadata.
- Audit records use independent identifiers without account/workspace cascade foreign keys, so the history remains available after the target account or workspace is deleted.
- Each logged mutation and its audit row are committed in the same database transaction (or statement), so a failed audit write rolls the associated change back.
- The audit table and indexes are initialized idempotently with the database schema. There is no audit-log deletion UI or retention job in this release.

## Before onboarding paying customers

- Configure and verify an email delivery provider for account verification and invitation delivery.
- Run a multi-account isolation test with at least two distinct client organizations and two users in one organization.
- Verify database backups and restore procedures before enabling permanent account deletion for live customer data.
- Add production monitoring and an explicit audit-log retention policy.


## Password recovery

- The sign-in screen includes **Forgot password?**.
- Reset requests return a generic response whether or not an active account exists, to reduce account enumeration.
- Reset tokens are stored as SHA-256 hashes, expire after 20 minutes, and can only be used once.
- A successful password change invalidates all active sessions for that account.
- Outbound email uses the Resend API. Configure `RESEND_API_KEY` as a server-side Vercel environment variable.
- For an initial personal test without a custom domain, the sender defaults to `VELTRIX <onboarding@resend.dev>`. Resend allows this test sender to deliver only to the email address registered with the Resend account. Create the Resend account with the same permanent email address used by the Veltrix account you want to recover.
- To send password-reset email to other Veltrix users later, verify a domain in Resend and set `VELTRIX_EMAIL_FROM` to an address on that domain, such as `VELTRIX <no-reply@your-verified-domain.com>`.
- `VELTRIX_APP_URL` is optional; it defaults to `https://veltrix-product.vercel.app`. Override it only when the canonical app URL changes.
- Keep the Resend key server-only. Do not add it to client-side Vite variables or commit it to the repository.

## Preview and Production database separation

- The `feat/admin-multitenant-management` Preview deployment uses the branch-scoped `VELTRIX_PREVIEW_APP_DATABASE_URL` secret.
- That secret points to the empty `veltrix_preview` database using the restricted `veltrix_preview_app` role.
- The server creates tenant-ownership and account-deletion functions only when they are missing. It does not attempt `CREATE OR REPLACE` on functions already owned by the database-owner role, which avoids permission failures when the app runs under the restricted Preview role.
- When `VERCEL_ENV=preview`, the server uses only `VELTRIX_PREVIEW_APP_DATABASE_URL`. It does not fall back to the integration-managed `DATABASE_URL`, `POSTGRES_URL`, or `POSTGRES_PRISMA_URL`. If the Preview-specific variable is missing, database-backed routes fail closed.
- The Preview `VELTRIX_SUPER_ADMIN_USER_ID` variable is scoped to `feat/admin-multitenant-management`. The Production Super Admin ID is a separate setting and has not been changed by Preview testing.
- Production continues to use its existing Vercel/Neon connection variables. This PR's Preview verification did not migrate or write to the Production database.

## Preview verification status

The following were manually exercised by the project owner in the isolated Preview environment:

- Account registration with a second test email.
- Password-reset email receipt, reset-link use, and sign-in with the changed password.
- Workspace invitation / joining flow.
- Super Admin navigation and account-management interface.
- Account suspension, restoration, and deletion of a non-admin test account.

The latest Preview deployment passed the Vercel build (server bundle, TypeScript `tsc --noEmit`, and Vite build) and is Ready.

## Remaining gates before production merge / customer onboarding

- Verify that a normal user receives 403 responses from Super Admin APIs; do not rely only on the hidden Admin navigation item.
- Verify cross-organization isolation using two separate client workspaces, including attempts to read/update/delete each other's competitor and research records.
- Take and verify a Production database backup/snapshot before applying the runtime schema and ownership migration. Test that migration against a Production-like clone first; ambiguous legacy records are intentionally left unassigned when ownership cannot be established safely.
- Set the Production-only `VELTRIX_SUPER_ADMIN_USER_ID` to the intended existing Production account before the first database-backed request after deployment.
- For customer password-reset email, verify a sending domain in Resend and set Production `VELTRIX_EMAIL_FROM` to an address on that domain. The `onboarding@resend.dev` test sender is only suitable for the Resend account's own address.
- Invitation links are generated for copying and sending manually; invitation email delivery is not implemented.
- Confirm a backup/restore procedure and production monitoring before enabling permanent deletion for customer data. Administrative audit history is implemented in this PR; retention controls remain future work.

There is no automated test script in the current `package.json`; the feature checks above are manual Preview tests, not a substitute for the remaining authorization, tenant-isolation, and Production migration checks.

## Additional Preview security checks

- A normal-user session requested `GET /api/admin/overview` in the same browser and received HTTP 403 with `Super Admin access required.`
- A temporary Preview database fixture was created in two separate client organizations. Organization-scoped reads for competitors, research reports, and competitor snapshots returned only each organization's own fixture; cross-organization fixture reads returned zero rows.
- All six temporary QA records were deleted after the check; no fixture records remain.
- The project owner also completed the two-account browser test: a competitor saved in one client workspace was not visible in the other workspace, and remained available when returning to the owning account.

