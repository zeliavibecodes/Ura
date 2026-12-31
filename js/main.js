/* Start: the three tabs, then the first sync. */
function tab(t, first) {
  if (t !== tabOn || first) close();
  if ($('#today').classList.contains('hush') && t !== 'today') {
    cer++;
    $('#today').classList.remove('hush');
  }
  tabOn = t;
  $$('.tabs button').forEach((b) => b.setAttribute('aria-selected', b.dataset.t === t));
  for (const s of ['today', 'chapter', 'grim']) $('#' + s).hidden = s !== t;
  scrollTo(0, 0);
  if (t === 'today') today();
  if (t === 'chapter') {
    mon = sel.slice(0, 7);
    calendar();
  }
  if (t === 'grim') grim();
  measure();
  clock();
  pill();
  const to = [+(t === 'today'), +(t === 'chapter'), +(t === 'grim')];
  if (first) {
    w = to;
    trav = 0;
    if (!reduced()) anim(to, -5, 3200);
    else redraw();
  } else anim(to, 0, 950);
}
$$('.tabs button').forEach(
  (b) =>
    (b.onclick = () => {
      if (b.dataset.t === 'today' && tabOn !== 'today') sel = TODAY;
      tab(b.dataset.t);
    }),
);
/* after a sync brought something new; an open sheet is left alone */
function refresh() {
  if (tabOn === 'today' && !$('#today').classList.contains('hush')) {
    $('#line').lastElementChild.textContent = oracleCanReveal(sel) ? 'reveal' : 'read more';
    message(0);
  }
  if (!$('#sheet').hidden) return;
  if (tabOn === 'today') extras();
  else if (tabOn === 'chapter') calendar();
  else grim();
  pill();
}
tab('today', true);
sync().catch(() => {});

// A home-screen app may stay suspended across midnight. Reload only when it
// is visible and idle, so a new Tokyo day can be revealed without disturbing
// an unfinished note, manual prompt, or an in-flight reading.
let dayToast = false;
function oracleDayRollover() {
  if (IN_CLAUDE) {
    if (!document.hidden && tokyoDay() !== TK && !dayToast) {
      dayToast = true;
      toast('A new day has begun. Close Ura and open it again.');
    }
    return;
  }
  if (!document.hidden && tokyoDay() !== TK && $('#sheet').hidden && !oracleBusy.size && !busy) location.reload();
}
document.addEventListener('visibilitychange', oracleDayRollover);
addEventListener('pageshow', oracleDayRollover);
setInterval(oracleDayRollover, 60000);
