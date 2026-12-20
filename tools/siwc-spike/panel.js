const buttons = Object.fromEntries(['connect','test','disconnect'].map(id => [id, document.getElementById(id)]));
const status = document.getElementById('status');
const result = document.getElementById('result');
let polling;
async function refresh() {
  try {
    const res = await fetch('./state', { cache: 'no-store' });
    if (!res.ok) throw new Error();
    const s = await res.json();
    buttons.connect.disabled = s.busy || s.sharing;
    buttons.test.disabled = s.busy || !s.sharing;
    buttons.disconnect.disabled = s.busy;
    status.textContent = (s.mock ? 'Simulación. ' : '') + (s.busy ? 'Operación en curso…' : s.notice || (s.sharing ? 'Uso del plan habilitado.' : 'Sin conexión autorizada.'));
    result.textContent = s.result;
    clearTimeout(polling);
    if (s.busy) polling = setTimeout(refresh, 500);
  } catch {
    status.textContent = 'No se pudo contactar al auxiliar local.';
    for (const button of Object.values(buttons)) button.disabled = true;
  }
}
for (const [action, button] of Object.entries(buttons)) button.addEventListener('click', async () => {
  for (const b of Object.values(buttons)) b.disabled = true;
  try { await fetch('./' + action, { method: 'POST', headers: {'x-probe-action':'1'} }); }
  catch { status.textContent = 'No se pudo contactar al auxiliar local.'; }
  await refresh();
});
void refresh();
