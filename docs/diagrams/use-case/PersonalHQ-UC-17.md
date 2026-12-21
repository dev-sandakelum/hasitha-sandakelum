# UC-17 Speaker memories

**Status** — Implemented at `/admin#memories` and `/#memories`, between Journey and the blog preview.

**Actors** — Hasitha as the signed-in portfolio owner and visitors to the public homepage.

**Goal** — Share highlights from talks, panels and workshops in a photo gallery that the owner can update without editing the site.

## Main success scenario

1. The owner opens **Admin → Memories** and selects one or more photos. Each successful upload appears as a private draft with a thumbnail.
2. The owner adds a short description of the moment and publishes it. The description serves as alternative text and a caption in the full photo view.
3. The owner can choose which published photo takes the central position. The newest published photo leads until the owner makes a selection.
4. A visitor opens `/` and sees **Speaker memories** alongside the portfolio sections. A large central photo is surrounded by narrower, staggered stacks with rounded corners and a soft blue backdrop.
5. The visitor opens a photo to see the complete image and caption, browses the collection with buttons or arrow keys and closes it with the close button or Escape.
6. **Hide** blocks public access to the photo and thumbnail. **Unhide** restores visibility with the saved caption, publication date and featured setting.
7. The trash menu offers **Remove from gallery** to remove the record and keep the R2 files, or **Delete permanently** to erase the original and thumbnail from R2 as well. Both actions require confirmation. Permanent deletion first hides the record and marks it for retry until both files have been deleted.

## Display and access rules

- Adapt the composition to the available photos and screen width. Show up to 14 tiles in the desktop collage, with the entire collection accessible in the viewer. Never repeat a photo to fill space.
- Hide the entire section when there are no published photos or the gallery is unavailable. If the featured photo leaves the gallery, fall back to another published photo.
- Use the existing admin session and validate JPEG, PNG and WebP files up to 4 MB each. Only the owner can view drafts or modify the collection.
- Upload the image and thumbnail to the private Cloudflare R2 bucket as `speaker-memories/<id>.webp` and `speaker-memories/<id>-thumb.webp`. Store captions, publication and featured status in Supabase. Check the record before reading either file. Retain read access to older Supabase images.
- Report errors per upload so successful uploads remain available. Require a description before publication.

## Acceptance checks

- Verify the empty, single-photo, partial and full gallery at desktop and phone widths. Check keyboard controls and focus after closing the viewer.
- Verify that the public page and direct image requests exclude drafts and unpublished photos.
- Verify hide and unhide after refresh. Confirm that removing the entry leaves both files in R2, while permanent deletion removes both. Test cancellation and retry after a partial failure.
- Check invalid images and unauthorized writes. Confirm that the existing homepage loader, hero animation and blog preview still work.
