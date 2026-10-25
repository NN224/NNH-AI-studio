/** Scrolls the post text area into view and focuses it (after React has applied the new text). */
export function focusPostText(): void {
  requestAnimationFrame(() => {
    const el = document.getElementById("post-summary");
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    el?.focus({ preventScroll: true });
  });
}
