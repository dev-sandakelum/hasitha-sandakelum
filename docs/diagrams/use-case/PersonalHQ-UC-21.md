# UC-21 · Manage portfolio projects

The signed-in owner opens Admin → Projects to manage the featured work on the homepage.

1. Start with Chassé Studio and NexEra, preserving their previews.
2. Add a hidden draft or edit the name, stack, summary, details, cover and project link. Cancel leaves the saved version intact.
3. Show or hide a project without losing its details. Visitors receive only visible entries.
4. Confirm removal by name. Removing the last project leaves an empty collection. Uploaded files remain in storage.

Save the collection in private R2 with conditional writes. Reject unauthenticated requests, invalid links and stale saves. A failed read must never republish hidden projects. Check persistence after reload, visibility on the public page and both original previews.
