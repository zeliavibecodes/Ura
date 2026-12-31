/* ---------- the one button, and its sheet ---------- */
function due() {
  const y = shift(TODAY, -1);
  if (sel === TODAY && hour() < 17 && D[y] && (!quiet(y) || S.oracles[y]) && !S.days[y]?.v) return y;
  if (sel === TODAY) return S.oracles[sel] || S.days[sel]?.v ? sel : null;
  return sel < TODAY && (!quiet(sel) || S.oracles[sel]) ? sel : null;
}
function pill() {
  let t = '';
  if (tabOn === 'today') {
    const p = D[sel].ph,
      d = due();
    const q = toClose(),
      busy = d === TODAY && hour() >= 17 && !S.days[TODAY]?.v;
    t = $('#today').classList.contains('hush')
      ? ''
      : sel === TODAY && q >= 0 && !busy
        ? 'close this chapter'
        : sel === TODAY && p === 'new' && !S.sigils[TODAY]
          ? 'make a sigil'
          : sel === TODAY && p === 'full' && hour() < 17
            ? 'banish something'
            : !d
              ? ''
              : S.days[d]?.v
                ? 'edit note'
                : d === TODAY
                  ? 'note today'
                  : sel === TODAY
                    ? 'note yesterday'
                    : 'note this day';
  } else if (tabOn === 'chapter') t = S.chapters[focus() + 1]?.answer ? 'edit answer' : 'answer';
  $('#pill').hidden = !t;
  $('#pill span').textContent = t;
  $('#pill').dataset.k = t;
}
$('#pill').onclick = () => {
  const k = $('#pill').dataset.k;
  if (k.startsWith('close ')) ending(toClose());
  else if (k === 'make a sigil') wish();
  else if (k === 'banish something') KEPT.banish();
  else if (tabOn === 'chapter') answer(focus());
  else note(due());
};
function note(k) {
  const e = S.days[k] || {},
    said = e.said || say(k),
    watch = e.watch || (S.oracles[k]?.headline === said ? S.oracles[k].watch : '');
  sheet(
    `<h2>Was this true ${k === TODAY ? 'today' : k === shift(TODAY, -1) ? 'yesterday' : 'that day'}?</h2><p>${esc(said)}</p>${watch ? hd('watch for') + '<p class="tx">' + esc(watch) + '</p>' : ''}<div class="seg">${[
      ['yes', 'Yes'],
      ['part', 'In part'],
      ['no', 'No'],
    ]
      .map(([v, l]) => `<button data-v="${v}" aria-pressed="${e.v === v}">${l}</button>`)
      .join(
        '',
      )}</div><textarea id="ln" rows="3" maxlength="280" placeholder="One line about the day (optional)" aria-label="One line about the day">${esc(e.line || '')}</textarea><button class="go" id="ks"${e.v ? '' : ' disabled'}>Keep</button>`,
  );
  let v = e.v;
  $('.seg').onclick = (x) => {
    const b = x.target.closest('button');
    if (!b) return;
    v = b.dataset.v;
    $$('.seg button').forEach((y) => y.setAttribute('aria-pressed', y === b));
    $('#ks').disabled = false;
  };
  $('#ks').onclick = () => {
    put('days', k, { ...e, date: k, v, line: $('#ln').value.trim(), said, ...(watch ? { watch } : {}) });
    close();
    extras();
    pill();
    if (k !== sel) toast('Kept in your Grimoire');
  };
}
let back = null;
function sheet(h) {
  const s = $('#sheet');
  if (s.hidden) back = document.activeElement;
  s.innerHTML = '<div class="grip"></div>' + h;
  s.hidden = $('#scrim').hidden = false;
  s.scrollTop = 0;
  document.documentElement.style.overflow = 'hidden';
  s.focus({ preventScroll: true });
}
const close = () => {
  if ($('#sheet').hidden) return;
  $('#sheet').hidden = $('#scrim').hidden = true;
  $('#sheet').innerHTML = '';
  document.documentElement.style.overflow = '';
  back?.focus?.({ preventScroll: true });
};
$('#scrim').onclick = close;
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') close();
});
{
  let y = 0,
    ok = 0;
  const s = $('#sheet');
  s.addEventListener(
    'touchstart',
    (e) => {
      y = e.touches[0].clientY;
      ok = s.scrollTop <= 0 && e.target.tagName !== 'TEXTAREA';
    },
    { passive: true },
  );
  s.addEventListener(
    'touchend',
    (e) => {
      if (ok && e.changedTouches[0].clientY - y > 90) close();
    },
    { passive: true },
  );
}
