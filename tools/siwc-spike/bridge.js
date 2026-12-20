const protocol = 'talespire-chatgpt-probe-v1';
let peerOrigin, poll, requestInProgress = false;

function reply(data) {
  if (peerOrigin === undefined) return;
  window.parent.postMessage({ ...data, protocol }, peerOrigin === 'null' ? '*' : peerOrigin);
}

async function sync() {
  clearTimeout(poll);
  try {
    const response = await fetch('./state', { cache: 'no-store' });
    if (!response.ok) throw new Error();
    const { sharing, busy, result, notice, mock, loreProbe, campaignQuery, campaignFollowups, resultKind, requestId } = await response.json();
    reply({ type: 'state', sharing, busy, result, notice, mock, loreProbe, campaignQuery, campaignFollowups, resultKind, requestId });
    if (busy) poll = setTimeout(sync, 500);
  } catch {
    reply({ type: 'error' });
  }
}

window.addEventListener('message', async event => {
  if (window.parent === window || event.source !== window.parent || event.data?.protocol !== protocol) return;
  const type = event.data.type;
  if (type === 'hello' && peerOrigin === undefined) {
    peerOrigin = event.origin;
    await sync();
    return;
  }
  if (event.origin !== peerOrigin) return;
  if (type === 'status') { if (!requestInProgress) await sync(); return; }
  if (type === 'campaign-turn') {
    const { id, turn } = event.data;
    if (!Number.isSafeInteger(id) || id < 1) return;
    if (requestInProgress) { reply({ type:'campaign-turn-result', id, ok:false }); return; }
    requestInProgress = true;
    let value = null;
    try {
      const response = await fetch('./campaign-turn', { method:'POST', headers:{ 'content-type':'application/json', 'x-probe-action':'1' }, body:JSON.stringify(turn), signal:AbortSignal.timeout(37000) });
      if (response.ok) value = await response.json();
    } catch { /* The panel reports a local connection error. */ }
    finally { requestInProgress = false; }
    reply({ type:'campaign-turn-result', id, ok:value !== null, value });
    return;
  }
  if (requestInProgress || !['connect', 'test', 'disconnect', 'lore'].includes(type)) return;
  requestInProgress = true;
  clearTimeout(poll);
  try {
    const init = { method: 'POST', headers: { 'x-probe-action': '1' } };
    if (type === 'lore') {
      const { source } = event.data;
      if (!source || typeof source.excerpt !== 'string' || source.excerpt.length > 1800 || typeof source.title !== 'string' || source.title.length > 180 || source.chapter !== 32 || !/^[a-f0-9]{32}$/.test(source.requestId)) throw new Error();
      init.headers['content-type'] = 'application/json';
      init.body = JSON.stringify({ chapter: source.chapter, title: source.title, excerpt: source.excerpt, requestId: source.requestId });
    }
    const response = await fetch('./' + type, init);
    if (!response.ok && response.status !== 409) throw new Error();
    await sync();
  } catch {
    reply({ type: 'error' });
  } finally {
    requestInProgress = false;
  }
});
