# UC-23 · Accounts and connection map

**Status** — Implemented in Admin. Owner walkthrough pending.

**Actor** — Signed-in PersonalHQ owner

**Goal** — Find the right account, trace how to sign in, and check what else could be affected before changing a login or recovery account.

## Example walkthrough

The owner searches for “Vercel portfolio” and opens the matching account. The detail panel shows the saved path in plain language.

| Account | Relationship | Connected account |
| --- | --- | --- |
| Vercel · Portfolio | Signs in with | GitHub · Developer |
| GitHub · Developer | Signs in with | Google · Work |
| Google · Work | Recovers through | Google · Personal |

Opening Google · Work shows GitHub as a direct dependent and Vercel as an indirect dependent, with the path explaining why. Google · Personal appears separately under recovery. Selecting it shows which recovery arrangements need review. The owner enters each connection once. Both views derive from the same record.

These are illustrative, manually recorded relationships. A matching email alone never establishes a sign-in method.

## Navigation

Use the existing white Admin shell, title bar and expandable sidebar pattern. Keep workspace Settings separate.

```text
Accounts ▾
  Overview
  Google
  GitHub
  Vercel
  Microsoft
  Instagram
  Settings
```

- **Overview** stays first at `#accounts`. Show only the interactive force-directed mesh below the tabs. Drag nodes, pan, zoom, fit the graph or select an account to highlight its links. Use provider tabs for lists, search, bulk import and edits.
- **Provider groups** sit in the middle at `#accounts/group/<id>`. The Accounts sidebar entry opens a tab row inside the workspace, with pinned providers first. Stable IDs preserve links across renames.
- **Settings** stays last at `#accounts/settings`. Add, rename, reorder, pin and remove groups. Offer common names and icons as shortcuts and allow custom providers. Show the account count before removal. Require moving or deleting all records, including archived ones, before deleting a group.

## Everyday workflow

1. **Capture accounts quickly.** Choose a group and enter an email, username or provider ID. Add a short label such as Work, University or Portfolio to distinguish similar accounts. Offer Save and add another. For initial setup, allow pasting one identifier per line into a group, preview duplicates and save only confirmed rows.
2. **Find an account.** Search across labels, providers and identifiers from Overview. Each group uses the same searchable table with account, sign-in method, recovery account and dependent count. Default to active accounts. Show archived records through a filter. Use stacked rows on phones.
3. **Connect accounts.** Open a row in a side panel, choose a relationship, then search existing accounts across all groups. Show provider, label and identifier together. Allow creating a missing target inline without losing the original panel. Preview the complete sentence before saving.
4. **Record alternatives.** Allow several sign-in providers and a separate direct sign-in flag. Distinguish unknown from confirmed direct sign-in. Support a last-checked date set only when the owner confirms the details. Editing a connection clears its checked state.
5. **Review before changing access.** Show incoming and outgoing connections with Edit and Unlink. Before archiving or deleting, list affected accounts and offer to change individual links. Never silently redirect every dependent to a new account.
6. **Archive or remove.** Archive is reversible and preserves links. Flag active accounts pointing to archived records. Permanent removal requires explicit confirmation and zero remaining links. All changes affect only the PersonalHQ inventory. They never change an external account or its actual sign-in settings.

## Connection rules

| Relationship | Meaning of A → B | Reverse label on B |
| --- | --- | --- |
| Signs in with | A uses B for authentication | Used to sign in to |
| Recovers through | A uses B for account recovery | Recovery account for |
| Uses email from | A uses B’s mailbox for contact | Email used by |
| Related to | A and B have another association | Related to |

Keep the first three directional. Store a general association once and show it on both sides. Allow different relationship types between the same pair. Prevent self-links and duplicate links. A Google account may recover through another Google account.

## Map and impact review

- Start with the selected account in the center, dependents on the left and accounts it uses on the right. Show one hop initially. Expand a branch, select a new center, filter by relationship or reset. Offer the full map on demand. Keep unrelated accounts out of the initial view.
- Label arrows with the relationship and use distinct line styles so color is optional. Use the same paths in a keyboard-accessible list and default to that list on small screens.
- For **What depends on this?**, follow incoming sign-in links recursively. Count each dependent once, show its shortest path and identify recorded alternatives. Separate recovery exposure from sign-in dependencies. Exclude contact and general links from access calculations.
- Stop traversal at repeated nodes. Flag circular sign-in or recovery chains for review and show the loop. Distinguish a shared dependency reached by two paths from a real cycle.
- Prioritize actionable findings such as archived dependencies, circular chains and unknown sign-in methods. Let each finding open the exact account and connection. Describe potential impact only. Missing records cannot prove the owner will lose access.

## Storage and privacy

The single-owner implementation uses the authenticated Admin server and one encrypted R2 object per environment. It uses the existing R2 configuration and derives an encryption key from `PERSONALHQ_DATA_KEY`. Keep the original key available for recovery. Changing it without re-encryption makes saved inventory unreadable. Conditional writes protect against stale versions. No database migration is needed.

| Collection | Stored fields |
| --- | --- |
| `groups` | ID, name, array order, pinned |
| `accounts` | ID, group ID, identifier, optional label, direct sign-in status (yes/no/unknown), archived flag, last checked |
| `links` | Source ID, target ID, relationship |

- Scope every read and write to the authenticated owner. Enforce same-owner group and account references, restricted deletes and unique connection triples. Normalize endpoint order for symmetric links. Index both directions. Detect duplicate identifiers within a group while preserving the original spelling and provider-specific case rules.
- Keep account data private and responses uncached. Use opaque IDs in navigation. Exclude identifiers, search terms and connection details from analytics, copied errors, assistant context and public pages.
- Store metadata only. Never collect passwords, passkeys, access tokens, recovery codes or MFA secrets. No provider authorization, mailbox scanning or automatic account discovery is needed.
- Reuse UC-22 for failed requests and stale edits. Preserve drafts, show the last successful list when possible and avoid repeating an unconfirmed save. Use inline validation for duplicates and invalid selections.

## Delivery order

1. Build owner-scoped storage, Accounts navigation, group settings, quick entry, paste preview and search. Start with Google and GitHub identities, then add dependent services.
2. Build the account panel, typed links, reverse lookup, impact list, archive and safe removal. Verify the example chain before drawing it.
3. Add the interactive map and review list using the same traversal logic. Validate with a realistic inventory of at least 20 Google, 10 Vercel and 5 Microsoft accounts plus GitHub accounts.

## Acceptance checks

1. Add Instagram in Accounts Settings, rename it and reorder it. Overview and Settings retain their positions. A populated group cannot be removed.
2. Paste 20 Google identifiers with two repeated lines. Preview the duplicates and confirm only 20 unique accounts are created. Search finds the right account by label or identifier.
3. Recreate the walkthrough. Google · Work shows two sign-in dependents. Google · Personal shows recovery exposure. Adding an email-only link leaves the sign-in count unchanged.
4. Add an alternate sign-in route and a circular recovery pair. The map terminates, the loop is visible and shared dependents count once. Unlinking updates both views after reload.
5. Archive and restore an account with active dependents. Verify warnings appear and clear. Removing a linked account is blocked. No action contacts a provider.
6. Verify signed-out and cross-owner requests cannot read or modify inventory. Check an interrupted save, keyboard navigation and mobile layout. Confirm no identifiers appear in URLs, analytics or UC-22 diagnostics.
