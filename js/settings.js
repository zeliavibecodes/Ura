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

/* the website starts again with the new file; inside Claude the page stays and the account is updated */
const afterImport = () => {
  if (!IN_CLAUDE) return location.reload();
  sync()
    .then(() => toast('Everything is here'))
    .catch((e) => toast(e.message));
  close();
  refresh();
};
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
  if (IN_CLAUDE) return saveFileInClaude();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([exportFile()], { type: 'application/json' }));
  a.download = 'Ura private.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

function settings() {
  const on = SET.relay && SET.word;
  sheet(`<h2>Settings</h2>
    ${IN_CLAUDE ? `${hd('readings')}<p class="tx">Claude writes your readings. They count towards your Claude plan, with nothing extra to pay.</p>` : `${hd('chatgpt')}
    <p class="tx">${on ? 'ChatGPT writes your readings here in Ura.' : 'For now, Ura copies each question so you can paste it into the ChatGPT app. Add your relay to have the readings written here.'}</p>
    <input id="ra" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Relay address" aria-label="Relay address" value="${esc((SET.relay || '').replace(/^https:\/\/|\/api\/reading$/g, ''))}">
    <input id="rw" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Secret word" aria-label="Secret word" value="${esc(SET.word || '')}">
    <button class="go qt" id="rs">Save and check</button>`}
    ${hd('personal grimoire')}
    <p class="tx">Your editable portrait for daily, tarot, I Ching and chapter readings. ${IN_CLAUDE ? 'Kept privately in your Claude account' : 'Kept on this device'}, included in your private backup, and used only when you request a reading.</p>
    <button class="go qt" id="profile-open">Edit personal grimoire</button>
    ${IN_CLAUDE ? '' : hd('sync')}
    ${
      IN_CLAUDE ? '' : SET.gist
        ? `<p class="tx" id="sm">${SET.last ? 'Last saved to your GitHub Gist on ' + when(SET.last) + '.' : 'Connected to your GitHub Gist.'}</p><button class="go qt" id="sn">Sync now</button><button class="txt" id="sd">Disconnect this device</button>`
        : `<p class="tx">Keep your entries in a secret GitHub Gist, so they follow you to every device. The key you use for Yomu and Hibi works here too.</p>${keyField}<button class="go qt" id="sc">Connect</button>`
    }
    ${hd('backup')}
    <p class="tx">One file with everything Ura knows about you. Keep it somewhere private.</p>
    <button class="go qt" id="fs">Save my file</button><button class="txt" id="fo">Open a file</button>`);

  if ($('#rs')) $('#rs').onclick = async (e) => {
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
  $('#profile-open').onclick = () => profileSheet();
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
  $('#fo').onclick = () => pickFile(afterImport, toast);
}

/* A profile import is a draft: it replaces nothing until the owner taps Save. */
function profileSheet(draft) {
  const legacy = !draft && !store.get('oracle-profile') && S.life;
  draft = draft || getOracleProfile();
  if (legacy) draft = { ...draft, identity: S.life.slice(0, PROFILE_FIELDS.identity.limit) };
  sheet(`<h2>Personal grimoire</h2><p class="tx">Tell Ura what is true about your life, not what you think a witch should say. You can change any part of this.</p>
    <p class="tx">${IN_CLAUDE ? 'This portrait stays in your Claude account and in private backup files.' : 'This portrait stays on this device and in private backup files, not in GitHub sync.'} Non-sensitive fields are included in the prompt when you request a daily, tarot, I Ching or chapter reading${IN_CLAUDE ? '' : ' (including when you choose to copy it into ChatGPT)'}. Leave out anything you do not want to share with the reading model.</p>
    ${legacy ? '<p class="tx">Your old About you text is here as a draft. Review it and save to use the new portrait.</p>' : ''}
    ${Object.entries(PROFILE_FIELDS).map(([key, f]) => `<label class="hd" for="profile-${key}">${esc(f.label)}</label><p class="tx">${esc(f.hint)}</p><textarea id="profile-${key}" rows="4" maxlength="${f.limit}" aria-label="${esc(f.label)}">${esc(draft[key])}</textarea>`).join('')}
    <button class="go" id="profile-save">Save grimoire</button>
    <button class="txt" id="profile-import">Open a grimoire file</button>
    <button class="txt" id="profile-back">Back to settings</button>`);
  $('#profile-save').onclick = () => {
    const v = Object.fromEntries(Object.keys(PROFILE_FIELDS).map(k => [k, $('#profile-' + k).value]));
    if (!saveOracleProfile(v)) return toast('There is not enough room on this device.');
    toast('Personal grimoire saved');
    settings();
  };
  $('#profile-import').onclick = () => {
    const field = document.createElement('input'), original = $('#profile-save');
    field.type = 'file'; field.accept = '.json,application/json'; field.style.display = 'none';
    document.body.append(field);
    field.onchange = async () => {
      try {
        const file = field.files?.[0];
        if (!file) return;
        const incoming = readProfileFile(await file.text());
        if (original.isConnected) {
          profileSheet(incoming);
          toast('Review the imported portrait, then save it');
        }
      } catch (e) { toast(e.message); }
      finally { field.remove(); }
    };
    field.addEventListener('cancel', () => field.remove(), { once: true });
    field.click();
  };
  $('#profile-back').onclick = settings;
}
