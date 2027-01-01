/* Boot: opens the private file kept on this device, then loads the app.
   The chart, the calendar and the messages are personal, so they are never in this repository. */
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const RELEASE = 'again-1';

let ALMANAC = null;
try {
  ALMANAC = JSON.parse(localStorage.getItem('ura-almanac'));
} catch (e) {}
/* inside Claude the private file is part of the private page itself */
if (window.URA_ALMANAC && (window.URA_ALMANAC.made || 0) >= (ALMANAC?.made || 0)) ALMANAC = window.URA_ALMANAC;

const ALWAYS = ['js/store.js', 'js/settings.js'];
const APP = [
  'data/tarot.js',
  'data/iching.js',
  'data/rites.js',
  'js/base.js',
  'js/seal.js',
  'js/sky.js',
  'js/days.js',
  'js/grid.js',
  'js/today.js',
  'js/prompts.js',
  'js/oracle.js',
  'js/tarot.js',
  'js/iching.js',
  'js/write.js',
  'js/chapter-reader.js',
  'js/chapters.js',
  'js/grimoire.js',
  'js/spreads.js',
  'js/banish.js',
  'js/sheets.js',
  'js/main.js',
];

$(ALMANAC ? '#app' : '#hello').hidden = false;
/* in order, one after the other: each file can use what the earlier ones define */
for (const src of window.URA_IN_CLAUDE ? [] : [...ALWAYS, ...(ALMANAC ? APP : ['js/hello.js'])]) {
  const s = document.createElement('script');
  s.src = src + '?v=' + RELEASE;
  s.async = false;
  document.body.append(s);
}
