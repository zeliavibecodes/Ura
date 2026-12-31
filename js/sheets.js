/* ---------- the one button, and its sheet ---------- */
function due() {
  const y = shift(TODAY, -1);
  if (sel === TODAY && hour() < 17 && D[y] && (!quiet(y) || S.oracles[y]) && !dayHasNote(S.days[y])) return y;
  if (sel === TODAY) return S.oracles[sel] || dayHasNote(S.days[sel]) ? sel : null;
  return sel < TODAY && (!quiet(sel) || S.oracles[sel]) ? sel : null;
}
function pill() {
  let t = '';
  if (tabOn === 'today') {
    const p = D[sel].ph,
      d = due();
    const q = toClose(),
      busy = d === TODAY && hour() >= 17 && !dayHasNote(S.days[TODAY]);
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
              : dayHasNote(S.days[d])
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
  if (!k || k > tokyoDay()) return;
  const e = S.days[k] || {}, reading = S.oracles[k],
    initial = reflectionEntry(e, k, reading, say(k), e.v, e.watchOutcome, e.line),
    { said, watch } = initial,
    isOracle = !!watch && Number.isFinite(initial.oracleRevealedAt),
    label = k === TODAY ? 'today' : k === shift(TODAY, -1) ? 'yesterday' : 'that day',
    options = (items, attr, selected) => items.map(([v, l]) =>
      `<button type="button" data-${attr}="${v}" aria-pressed="${selected === v}">${l}</button>`).join('');
  let v = validResonance(e.v) ? e.v : '', outcome = validWatchOutcome(e.watchOutcome) ? e.watchOutcome : '';
  const legacy = !isOracle;
  const mismatched = isOracle && !reflectionMatches(initial, reading);
  sheet(
    `<h2>${isOracle ? (k === TODAY ? 'Today, in review' : 'Looking back') : `Was this true ${label}?`}</h2><p>${esc(said)}</p>${isOracle ? `${hd('What actually happened?')}<p class="tx">${esc(watch)}</p><div class="seg seg-four" id="watch-rating" role="group" aria-label="Did the predicted observation happen?">${options([['yes', 'Yes'], ['part', 'Partly'], ['no', 'No'], ['unsure', 'Not sure']], 'watch', outcome)}</div>${mismatched ? '<p class="tx">This note belongs to a different saved reading. It will not count towards the current reading’s results.</p>' : ''}${k === tokyoDay() ? '<p class="tx">You can come back at the end of the day if you’re not sure yet.</p>' : ''}${hd('Did the reading feel relevant?')}` : watch ? hd('watch for') + '<p class="tx">' + esc(watch) + '</p>' : ''}<div class="seg" id="resonance-rating" role="group" aria-label="${isOracle ? 'Did the reading feel relevant?' : 'Was this true?'}">${options([
      ['yes', 'Yes'],
      ['part', 'In part'],
      ['no', 'No'],
    ], 'v', v)}</div><textarea id="ln" rows="3" maxlength="280" placeholder="${isOracle ? 'What actually happened, in your own words (optional)' : 'One line about the day (optional)'}" aria-label="One line about the day">${esc(e.line || '')}</textarea><button class="go" id="ks" disabled>Keep</button>`,
  );
  const update = () => { $('#ks').disabled = legacy ? !validResonance(v) : !(validResonance(v) || validWatchOutcome(outcome) || $('#ln').value.trim()); };
  const select = (id, attr, change) => {
    const group = $(id);
    group.onclick = (x) => {
      const b = x.target.closest('button');
      if (!b || !group.contains(b)) return;
      const selected = isOracle && b.getAttribute('aria-pressed') === 'true' ? '' : b.dataset[attr];
      change(selected);
      group.querySelectorAll('button').forEach(y => y.setAttribute('aria-pressed', String(y.dataset[attr] === selected)));
      update();
    };
  };
  select('#resonance-rating', 'v', value => { v = value; });
  if (isOracle) select('#watch-rating', 'watch', value => { outcome = value; });
  $('#ln').oninput = update;
  update();
  $('#ks').onclick = () => {
    if ($('#ks').disabled) return;
    put('days', k, reflectionEntry(initial, k, reading, said, v, outcome, $('#ln').value));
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
