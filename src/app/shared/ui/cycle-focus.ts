// Only handle the two boundaries. Inside the surface the browser preserves
// native Tab order, including the controls that appear or disappear while editing.
export function cycleFocus(event: KeyboardEvent, surface: HTMLElement): void {
  if (
    event.key !== 'Tab' ||
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey
  )
    return;
  const targets = Array.from(
    surface.querySelectorAll<HTMLElement>(
      'a[href],button,input,select,textarea,[tabindex],summary,[contenteditable="true"]',
    ),
  ).filter(
    (item) =>
      item.tabIndex >= 0 &&
      !item.matches(':disabled') &&
      !item.closest('[inert], [hidden]') &&
      item.getClientRects().length &&
      getComputedStyle(item).visibility === 'visible',
  );
  const first = targets.at(0);
  const last = targets.at(-1);
  const active = surface.ownerDocument.activeElement;
  if (!first || !last || active === surface || active === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
}
