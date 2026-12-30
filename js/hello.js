/* The first page on a new device. */
$('#hello').innerHTML = `
  <h1>Ura</h1>
  <p class="tx">Your chart and your diary are private, so they live in a file of your own. Open it here to begin.</p>
  <button class="go" id="hf">Open my file</button>
  <h2 class="st2">Used Ura before?</h2>
  <p class="tx">Paste your GitHub key and everything comes back.</p>
  ${keyField}
  <button class="go qt" id="hc">Connect</button>`;
$('#hf').onclick = () => pickFile(() => location.reload(), toast);
$('#hc').onclick = async (e) => {
  const b = e.currentTarget,
    k = $('#gk').value.trim();
  if (!k) return $('#gk').focus();
  b.disabled = true;
  b.textContent = 'One moment…';
  try {
    const list = await ((SET.gh = k), gh('GET', '/gists?per_page=100'));
    if (!list.some((x) => x.files?.['ura-almanac.json']))
      throw new Error('There is no Ura saved with this key yet. Open your file instead.');
    await connect(k);
    location.reload();
  } catch (x) {
    toast(x.message);
    b.disabled = false;
    b.textContent = 'Connect';
  }
};
