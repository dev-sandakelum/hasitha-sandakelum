# UC-14 Manage public site links

See [UC-14.1 for homepage hero visibility](PersonalHQ-UC-14.1.md).

The owner manages shared destinations in Admin → Links. Visitors see working, configured actions without placeholder links.

1. Sign in with the existing owner session and open Links.
2. Review social profiles, email, shortcuts, portfolio navigation and return links. Edit a URL, test the destination, or clear it to hide the action.
3. Save changes. Validate on the server, persist the whole set atomically in Supabase, then confirm the saved values.
4. On reload, every public use of the same key reflects the change. Both LinkedIn buttons use one setting.
5. Empty or malformed links never produce clickable placeholders. If storage fails, retain unsaved edits and report the error. Public pages retain safe built-in navigation and hide unavailable external actions.

Only the signed-in owner may change settings. Accept HTTPS URLs, email addresses for email, and known local destinations. Reject credentials, unsupported schemes and unknown keys. Test links open in the owner's browser. URL validation cannot guarantee external availability.

Scope covers shared public links across the portfolio, blog, feedback and error pages. Article-specific Markdown links remain editable in Blogs. Generated article IDs, pagination, heading anchors and admin controls follow their own routes.

## Checks

- Reject unauthenticated edits and invalid destinations without changing saved data.
- Save, reload, verify repeated links, clear a social URL and confirm its button disappears.
- Verify the portfolio and public navigation remain usable when optional links are absent.
