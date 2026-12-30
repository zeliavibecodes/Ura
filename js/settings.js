/* Settings, and the pieces the welcome page shares with it. */
const when = (t) =>
  new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const relayUrl = (t) => {
  t = t
    .trim()
    .replace(/^https?:\/\//, '')
    .replace(/\/+$/, '');
  return t ? 'https://' + (t.includes('/api/') ? t : t + '/api/reading') : '';
};
const keyField =
  '<input id="gk" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="GitHub key" aria-label="GitHub key">';

function pickFile(done, fail) {
  const i = document.createElement('input');
  i.type = 'file';
  i.accept = '.json,application/json';
  i.style.display = 'none';
  document.body.append(i);
  i.onchange = async () => {
    try {
      importFile(await i.files[0].text());
      done();
    } catch (e) {
      fail(e.message);
    }
    i.remove();
  };
  i.click();
}
function saveFile() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([exportFile()], { type: 'application/json' }));
  a.download = 'Ura private.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

function settings() {
  const on = SET.relay && SET.word;
  sheet(`<h2>Settings</h2>
    ${hd('chatgpt')}
    <p class="tx">${on ? 'ChatGPT writes your readings here in Ura.' : 'For now, Ura copies each question so you can paste it into the ChatGPT app. Add your relay to have the readings written here.'}</p>
    <input id="ra" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Relay address" aria-label="Relay address" value="${esc((SET.relay || '').replace(/^https:\/\/|\/api\/reading$/g, ''))}">
    <input id="rw" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Secret word" aria-label="Secret word" value="${esc(SET.word || '')}">
    <button class="go qt" id="rs">Save and check</button>
    ${hd('about you')}
    <p class="tx">ChatGPT reads this before it writes.</p>
    <textarea id="lf" rows="4" maxlength="600" aria-label="About you">${esc(S.life)}</textarea>
    ${hd('sync')}
    ${
      SET.gist
        ? `<p class="tx" id="sm">${SET.last ? 'Last saved to your GitHub Gist on ' + when(SET.last) + '.' : 'Connected to your GitHub Gist.'}</p><button class="go qt" id="sn">Sync now</button><button class="txt" id="sd">Disconnect this device</button>`
        : `<p class="tx">Keep your entries in a secret GitHub Gist, so they follow you to every device. The key you use for Yomu and Hibi works here too.</p>${keyField}<button class="go qt" id="sc">Connect</button>`
    }
    ${hd('backup')}
    <p class="tx">One file with everything Ura knows about you. Keep it somewhere private.</p>
    <button class="go qt" id="fs">Save my file</button><button class="txt" id="fo">Open a file</button>`);

  $('#rs').onclick = async (e) => {
    const b = e.currentTarget,
      relay = relayUrl($('#ra').value),
      word = $('#rw').value.trim();
    if (!relay && !word) {
      delete SET.relay;
      delete SET.word;
      saveSet();
      return toast('Relay removed');
    }
    if (!relay || !word) return toast('Fill in both the address and the secret word.');
    b.disabled = true;
    b.textContent = 'Checking…';
    let code = 'reach';
    try {
      const r = await fetch(relay, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word, check: true }),
      });
      code = r.ok ? '' : (await r.json()).code;
    } catch (x) {}
    if (!code) {
      Object.assign(SET, { relay, word });
      saveSet();
    }
    b.disabled = false;
    b.textContent = 'Save and check';
    toast(
      code
        ? {
            reach: 'Nothing answered at this address. Check it and try again.',
            word: 'The secret word does not match the one in Vercel.',
            setup: TROUBLE.setup,
          }[code] || 'The relay answered with an error.'
        : 'ChatGPT is connected',
    );
  };
  $('#lf').onchange = () => { setLife($('#lf').value.trim()); toast('Saved'); };
  const run = async (b, f) => {
    const old = b.textContent;
    b.disabled = true;
    b.textContent = 'One moment…';
    try {
      await f();
      settings();
    } catch (x) {
      toast(x.message);
      b.disabled = false;
      b.textContent = old;
    }
  };
  if ($('#sc'))
    $('#sc').onclick = (e) => {
      const k = $('#gk').value.trim();
      if (k) run(e.currentTarget, () => connect(k));
    };
  if ($('#sn')) $('#sn').onclick = (e) => run(e.currentTarget, sync);
  if ($('#sd'))
    $('#sd').onclick = () => {
      for (const k of ['gh', 'gist', 'last']) delete SET[k];
      saveSet();
      settings();
      toast('Disconnected. Your entries stay here and in the Gist.');
    };
  $('#fs').onclick = saveFile;
  $('#fo').onclick = () => pickFile(() => location.reload(), toast);
}
