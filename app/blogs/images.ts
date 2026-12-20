export const maxBytes = 4 * 1024 * 1024;
export const imagePath = (post: string, image: string) =>
  "/admin/blog-image?key=" + post + "/" + image;
export function uploadedImage(src: string, post: string) {
  const prefix = imagePath(post, "");
  return (
    src.startsWith(prefix) &&
    /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(
      src.slice(prefix.length),
    )
  );
}
