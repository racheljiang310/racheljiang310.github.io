// Moving to a neighboring page: the small stamp or postcard in the link is the one that flies to the next page.
document.querySelectorAll<HTMLAnchorElement>('.neighbors a').forEach((a) =>
  a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const mine = document.querySelector<HTMLElement>('.landed > *')!;
    a.querySelector<HTMLElement>('.piece')!.style.viewTransitionName = getComputedStyle(mine).viewTransitionName;
    mine.style.viewTransitionName = 'none';
  }),
);
// If the browser restores this page later, hand the name back to the page's own piece.
addEventListener('pageshow', (e) => {
  if (e.persisted) document.querySelectorAll<HTMLElement>('.piece, .landed > *').forEach((s) => (s.style.viewTransitionName = ''));
});
