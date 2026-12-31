/* Asking ChatGPT. With the relay set up, texts arrive by themselves.
   Without it, Ura copies the question for the ChatGPT app and you paste the answer back. */
async function chatgpt(prompt) {
  let r;
  try {
    r = await fetch(SET.relay, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ word: SET.word, prompt }),
    });
  } catch (e) {
    throw { code: 'reach' };
  }
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.text) throw { code: d.code || 'empty' };
  return d.text.trim();
}
/* inside Claude, Claude writes; on the website, ChatGPT through the relay */
const canWrite = () => IN_CLAUDE || !!(SET.relay && SET.word);
const askWriter = (prompt) => (IN_CLAUDE ? askClaude(prompt) : chatgpt(prompt));
const TROUBLE = {
  limit: 'You have reached your Claude limit for now. Try again later.',
  denied: 'Ura needs your permission to ask Claude. Tap again and allow it.',
  off: 'Claude is not available here. Open Ura in the Claude app.',
  claude: 'Claude could not finish the reading. Tap to try again.',
  word: 'The secret word does not match. Check it in Settings.',
  key: 'OpenAI did not accept the key in Vercel.',
  credit: 'Your OpenAI credit has run out.',
  busy: 'ChatGPT is busy. Try again in a minute.',
  reach: 'ChatGPT could not be reached. Check your connection.',
  setup: 'The relay is missing its key or its secret word in Vercel.',
};

async function compose(b, out, prompt, done, faults = FAULTS, strict = false) {
  if (!canWrite()) return byHand(b, out, prompt, done, strict ? faults : null);
  const old = b.textContent,
    was = out.innerHTML;
  let msg = '';
  b.disabled = true;
  b.textContent = 'Writing…';
  out.style.transition = 'opacity .6s';
  out.style.opacity = 0.3;
  try {
    let t = await askWriter(prompt);
    const f = faults(t);
    if (f.length)
      try {
        const instruction = `\n\nWrite it again, because ${f.join(' and ')}. Reply with the new version only.`;
        const prior = `\n\nYour first version was:\n${t}`;
        const retry = prompt + (prompt.length + prior.length + instruction.length <= 14000 ? prior : '') + instruction;
        const u = await askWriter(retry);
        if (faults(u).length <= f.length) t = u;
      } catch (e) {}
    if (strict && faults(t).length) {
      out.innerHTML = was;
      b.textContent = old;
      msg = 'The reading did not follow its instructions. Tap to try again.';
    } else show(b, out, t, done);
  } catch (e) {
    out.innerHTML = was;
    b.textContent = old;
    msg = TROUBLE[e?.code] || 'That did not work. Tap to try again.';
  }
  out.style.opacity = 1;
  b.disabled = false;
  if (msg) toast(msg);
}
function show(b, out, t, done) {
  out.innerHTML = reduced() ? prose(t) : inkIn(t);
  done(t);
  b.textContent = 'Write it again';
  if (out.isConnected) out.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
}
/* the prompt is copied, never put in a web address */
async function byHand(b, out, prompt, done, faults = null) {
  let ok = true;
  try {
    await navigator.clipboard.writeText(prompt + '\n\nReply with the text only.');
  } catch (e) {
    ok = false;
  }
  if (!ok) return toast('The question could not be copied. Tap to try again.');
  const was = out.innerHTML,
    old = b.textContent;
  out.innerHTML = `<p class="tx">Your question is copied. Paste it into ChatGPT, then paste the answer here.</p>
    <a class="go ln" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">Open ChatGPT</a>
    <textarea id="ph" rows="4" style="margin-top:14px" placeholder="The answer" aria-label="The answer from ChatGPT"></textarea>
    <button class="go" id="pk">Keep this answer</button><button class="txt" id="px">Cancel</button>`;
  b.hidden = true;
  const back = () => {
    b.hidden = false;
    b.textContent = old;
  };
  $('#pk').onclick = () => {
    const t = $('#ph').value.trim();
    if (!t) return $('#ph').focus();
    if (faults && faults(t).length) return toast("Check the pasted reading: " + faults(t).join("; ") + ".");
    back();
    show(b, out, t, done);
  };
  $('#px').onclick = () => {
    out.innerHTML = was;
    back();
  };
}
