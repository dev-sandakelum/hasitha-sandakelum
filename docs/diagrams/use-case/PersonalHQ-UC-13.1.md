# UC-13.1 Add managed social links to a blog

The signed-in owner can add one link or a group of links to a new or existing article using destinations already configured in UC-14.

1. Open Admin → Blogs and add a Social links block from the toolbar or insert menu.
2. Select one or more saved profiles, email or other configured destinations. Select again to remove one. The group follows selection order.
3. Reorder, duplicate or delete the block like other article blocks. Preview the resulting buttons before publishing.
4. Save references in Markdown, for example `{{links:github}}` or `{{links:github,linkedin}}` on a separate line. Do not copy destination URLs into the post.
5. Resolve each key using UC-14 on preview and public display. Changes take effect without republishing. Hide cleared, unknown and invalid destinations and suppress an empty group.

If no links are configured, direct the owner to Admin → Links. Never allow a custom URL inside a social block. Ordinary Markdown links remain independent.

Display each destination’s logo alongside its label in the picker, preview and published article. Use a matching icon for email or a destination without a brand logo.

## Acceptance checks

- Save and reopen a single link and an ordered group in Split view.
- Confirm only configured destinations are selectable. Verify removed links disappear from the public page and edits to destinations follow UC-14.
- Ensure manually entered unknown keys, duplicate keys and URL strings cannot create extra buttons. Leave examples inside code blocks untouched.

