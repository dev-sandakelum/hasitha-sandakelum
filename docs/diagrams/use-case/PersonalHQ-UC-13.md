# UC-13 Publish and read blog posts

**PersonalHQ — Next.js personal website / Fully dressed use case**

The owner writes and publishes posts quickly. Readers browse published posts at `/blogs` and open a specific post at `/blogs?id=<post-id>`.

## Scope and actors

- **Scope and level** — Public blog and owner-only admin publishing workflow. User goal.
- **Primary actor** — The website owner.
- **Supporting actor** — A visitor who reads published posts.
- **Owner’s interests** — Publish quickly, retain drafts and control which posts are public.
- **Trigger** — The owner selects **New post** in the admin blog area.

## Preconditions

1. The owner is signed in and authorized to manage blog posts.
2. The Next.js server is connected to the database and can save and read posts.
3. A visitor can view published posts without signing in.

## Main success scenario

1. The owner signs in, opens **Admin → Blogs** and selects **New post**.
2. PersonalHQ creates a draft with a unique ID. The owner enters a title and writes the body in Markdown. A summary and cover image are optional.
3. The owner previews the article, then selects **Publish**.
4. The server verifies ownership, validates the content and saves the published state.
5. PersonalHQ confirms publication and shows a copyable link in the form `/blogs?id=<post-id>`.
6. A visitor opens `/blogs`, sees the new post in the list and selects it.
7. PersonalHQ opens the article at its ID URL and displays the title, publication date, content and optional cover. A back link returns to the list.

## Extensions and exceptions

- **2a. Save draft** — The owner saves an unfinished post and returns later. Drafts are absent from the public list and public ID URLs.
- **3a. Invalid or empty content** — Explain the missing title or body and retain the draft.
- **4a. Database failure** — Keep the editor content available and show an error. Report success only after the database confirms the write. If the result is uncertain, check the existing post ID before retrying.
- **4b. Unauthorized request** — Reject create, edit and publish requests from anyone other than the owner.
- **6a. No published posts** — Show a helpful empty state.
- **7a. Missing, malformed, unknown or unpublished ID** — With no ID, show the list. For a bad, unknown or unpublished ID, show a not-found page without revealing draft content.
- **7b. Copy or share link** — Share the stable ID URL. Editing the title does not change that URL.

## Guarantees

- **Success** — One published post appears in the list and opens through its stable ID URL after reload.
- **Minimum** — A failed or cancelled publish does not make an incomplete post public or change other posts.

## Recommended fast writing workflow

Use the same owner-only **Admin → Blogs → Quick write** editor for new posts, saved drafts and published posts. Keep the article title, summary and cover separate from the body.

The vertical toolbar switches between **Details** (title, summary and cover), **Editor** (article body) and **Preview** (the current article). Show only one at a time on the same page. Start new posts in Details and open existing posts for editing in Editor. Preserve unsaved changes and the selected writing mode when switching. Show block insertion tools only while editing the body.

Offer **Blocks**, **Split** and **Markdown** views. In the visual editor the owner can insert, edit, duplicate, remove and reorder headings, paragraphs, links, images, lists, quotes, code and dividers. Provide drag handles with touch and keyboard support. Images support uploads, replacement, alt text and HTTPS URLs. Links have separate label and destination fields.

In Split view, show editable Markdown alongside the blocks. Update both directions immediately. Preserve existing Markdown, including formatting and unrecognized constructs, when opening a post or switching views. Allow paste or drag-and-drop of Markdown text. Preview, save draft and publish all use the same body.

The owner can upload a cover or insert an image at the Markdown cursor. Accept JPEG, PNG and WebP up to 4 MB. Keep existing HTTPS image links working. Show the cover in the editor and both image types in preview. The owner can replace or remove a cover before saving.

Validate owner access, post ID, file size and decoded image format on the server. Upload new cover and inline images to the private Cloudflare R2 bucket under `blog-images/<post-id>/<image-id>.webp`. Save the existing site-relative image URLs with the article in Supabase. Only serve images publicly while referenced by the published post. Read older files from Supabase Storage when they are absent from R2. Failed uploads must retain existing content and explain how to retry.

## Admin blog management

See [UC-13.1](PersonalHQ-UC-13.1.md) for inserting individual social links and link groups from UC-14.

- **Admin → Blogs** — Show each post’s status with Preview, Edit and either Publish or Unpublish. Publishing from the list uses the saved draft. Confirm visibility changes before applying them from the list.
- **Unpublish** — After confirmation, return the published post to a private draft. In Quick write, save current edits with the draft. Keep the ID, content and uploaded images. Remove the public listing, article access and anonymous access to its hosted images. Cancelling leaves the current state intact.
- **Republish** — Validate the draft and publish it again at the same URL with a new publication date. Only update the status shown after the server confirms the save.
- **Quick write** — Create and publish posts within the admin area. After publishing, show the public ID link. The owner can return to edit the post.
- **Access** — Only the signed-in owner can open admin blog pages or call their create, edit, draft-preview and publish operations. Check authorization on the server.

## Page design

- **List** — `/blogs` shows all published posts, newest first, with a title, short summary and publication date. Use pagination or a load-more control when the list grows.
- **Article** — `/blogs?id=<post-id>` shows a readable article, optional cover image, headings and a back-to-list link. Provide a table of contents for posts with headings when useful.
- **Style** — Use the references for a clean reading column, generous white space and simple navigation. Adapt those ideas to the existing PersonalHQ visual identity.

## Implementation notes and acceptance checks

- Store a unique ID, title, Markdown body, optional summary and cover reference, draft or published status, and creation, update and publication times. Derive the author from the signed-in owner on the server.
- Render Markdown safely, sanitize HTML and validate links. Check authorization on the server for all writes and draft previews.
- Return only published content on public list and detail requests. Use a database query with pagination for the list. On publish or edit, invalidate or refresh affected cached pages so readers see the latest content.
- [ ] Sign in as the owner, open Admin → Blogs, select New post and publish. Verify a visitor cannot access the admin editor or its endpoints.
- [ ] Publish a post and confirm it appears once on `/blogs` and opens through its ID URL after reload.
- [ ] Save a draft and confirm it is unavailable in the public list and via a public ID URL.
- [ ] Unpublish from the list and editor. Verify anonymous requests cannot access the post or uploaded images. Republish and confirm the same ID appears once.
- [ ] Change a published post’s title and verify its ID link remains the same and displays the update.
- [ ] Open an invalid or unknown ID and verify a clear not-found state. Open `/blogs` without an ID and verify the list.
- [ ] Interrupt a publish and retry. Verify there is at most one post and the owner sees the final saved state.
- [ ] Verify a visitor cannot create, edit, preview drafts or publish through direct requests.
- [ ] Upload a cover and inline image, preview and reload a saved draft. Verify anonymous image requests fail until publication.
- [ ] Replace the cover and verify the old version stays live until publishing changes. Reject oversized or invalid images without losing edits.
- [ ] Reorder blocks, change a link and edit Markdown in Split view. Verify both panes, preview and the reopened draft agree.
