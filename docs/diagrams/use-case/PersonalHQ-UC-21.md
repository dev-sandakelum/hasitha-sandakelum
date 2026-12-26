# UC-21 · Manage portfolio projects

The signed-in owner opens **Admin → Projects** and switches between two sub-tabs. **Projects** opens by default and manages featured work on the homepage. **Links** keeps public URLs for any project, including experiments, work in progress and finished projects.

## Projects · Existing behavior

1. Start with Chassé Studio and NexEra, preserving their previews.
2. Add a hidden draft or edit the name, stack, summary, details, cover and project link. Cancel leaves the saved version intact.
3. Show or hide a project without losing its details. Visitors receive only visible entries.
4. Confirm removal by name. Removing the last project leaves an empty collection. Uploaded files remain in storage.

## Links

1. Group saved links by project name. Show each link’s label, destination, and Open, Edit and Delete actions. The empty view offers **Add link**.
2. Choose an existing project or enter a standalone project name. Add a label such as Live site, Demo, Repository or Docs and a public HTTP or HTTPS URL. Allow multiple destinations per project. No cover, completion status or homepage entry is required.
3. Open a destination in a new tab. Edit the project assignment, label or URL. Cancel keeps the saved values. Reject invalid URLs and duplicate destinations within the same project.
4. Confirm deletion using the project name and destination. Delete only the selected link. Keep the project, its homepage button and all other links intact.
5. Keep links when a project is hidden or removed. Track associated projects by stable ID so renames carry through. On removal, retain the last project name as a standalone group.

For each link, optionally select the GitHub account that owns the code and the Vercel account that hosts the deployment from UC-23. Store only account IDs. Show current labels and identifiers in Admin, flag archived or missing accounts and allow reassignment or unlinking. Removing a directory entry leaves both accounts intact.

The directory is visible only to the owner. Adding a public URL never publishes a project or changes homepage visibility. The separate **Admin → Links** tab in UC-14 continues to manage site-wide destinations.

## Storage and recovery

Persist project records and directory links in Supabase with owner-only writes and revision checks. Keep uploaded covers in R2. Existing project records must load with an empty directory when no links have been added. Exclude directory data from public responses. Reject unauthenticated requests and stale saves. Preserve unsaved edits after a failed write. A failed read must never republish hidden projects.

## Acceptance checks

- Confirm both original previews and homepage visibility still work after reload.
- Add a demo and repository for an unfinished project without creating a homepage card. Reload and verify both destinations.
- Edit one URL, cancel a second edit, then delete one link. Verify the other link and homepage button remain unchanged.
- Rename, hide and remove a linked project. Confirm its links remain accessible under the latest name and stay out of public responses.
