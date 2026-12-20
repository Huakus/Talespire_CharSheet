import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';

for (const mock of (process.argv.includes("--mock-only") ? [true] : [true, false])) {
  const child = spawn(process.execPath, ['tools/siwc-spike/server.mjs', ...(mock ? ['--mock'] : [])], { windowsHide: true, env: { ...process.env, ...(mock ? { SIWC_SMOKE_ALT_PORT: "1" } : {}) } });
  try {
    const url = await Promise.race([
      new Promise((resolve, reject) => {
        let out = '';
        child.stdout.on('data', chunk => {
          out += chunk;
          const match = out.match(/http:\/\/127\.0\.0\.1:1837[12]\/probe\/[\w-]{32}\//);
          if (match) resolve(match[0]);
        });
        child.stderr.once('data', chunk => reject(Error(chunk.toString())));
        child.once('error', reject);
        child.once('exit', code => reject(Error('Auxiliar salió: ' + code)));
      }),
      delay(10000, null, { ref: false }).then(() => { throw Error('No arrancó el auxiliar.'); }),
    ]);
    const origin = new URL(url).origin;
    const status = async () => { const r = await fetch(url + 'state'); assert.equal(r.status, 200); return r.json(); };
    const post = (action, data) => fetch(url + action, { method:'POST', headers:{ origin, 'x-probe-action':'1', ...(data === undefined ? {} : { 'content-type':'application/json' }) }, body: data === undefined ? undefined : JSON.stringify(data) });
    const specimen = { chapter:32, title:'Capítulo ficticio', excerpt:'En la parte de atrás se encontraron con Custodio de Ejemplo. Fragmento ficticio.', requestId:'0'.repeat(32) };
    const settled = async () => {
      for (let i = 0; i < 60; i++) { const s = await status(); if (!s.busy) return s; await delay(30); }
      throw Error('Operación sin resultado');
    };
    assert.equal((await fetch(url)).status, 200);
    assert.match(await (await fetch(url + 'bridge')).text(), /bridge\.js/);
    assert.match((await fetch(url + 'bridge.js')).headers.get('content-type'), /javascript/);
    assert.equal((await fetch(origin + '/bridge')).status, 404);
    assert.equal((await fetch(origin + '/')).status, 404);
    assert.equal((await fetch(url + 'connect', { method:'POST', headers:{ origin:'https://example.invalid', 'x-probe-action':'1' } })).status, 403);
    if (mock) {
      assert.equal((await post('test')).status,202); assert.equal((await settled()).result,'');
      assert.equal((await post('connect')).status,202); assert.equal((await settled()).sharing,true);
      assert.equal((await post('test')).status,202); assert.match((await settled()).result,/Prueba simulada/);
      assert.equal((await post('lore', {...specimen, chapter:31})).status,400);
      assert.equal((await post('lore', {...specimen, excerpt:'x'.repeat(10000)})).status,400);
      assert.equal((await post('lore', {...specimen, requestId:'no-válido'})).status,400);
      assert.equal((await post('lore', specimen)).status,202); const lore = await settled(); assert.equal(lore.resultKind,'lore'); assert.equal(lore.requestId,specimen.requestId); assert.match(lore.result,/Consulta de crónica simulada/);
      const index = [{key:'chapter:1',title:'Crónica ficticia',aliases:[],chapterNumber:1}];
      const first = {question:'¿Qué pasó?', round:1, final:false, index, context:[], searches:[]};
      const a = await post('campaign-turn', first); assert.equal(a.status,200); assert.deepEqual((await a.json()).reads, [{key:'chapter:1',part:0}]);
      const context = [{ref:'chapter:1#0',title:'Crónica ficticia',chapterNumber:1,text:'Sucedió algo ficticio.',hasMore:false,related:[]}];
      assert.equal((await post('campaign-turn', {...first,context})).status,400);
      assert.equal((await post('campaign-turn', {...first,round:6,final:true})).status,400);
      assert.equal((await post('campaign-turn', {...first,previous:{question:'Consulta previa',answer:'Respuesta literal'}})).status,200);
      assert.equal((await post('campaign-turn', {...first,previous:{question:'Consulta previa',answer:'x'.repeat(5001)}})).status,400);
      const b = await post('campaign-turn', {...first,round:2,context}); assert.equal(b.status,200); assert.deepEqual((await b.json()).citations, ['chapter:1#0']);
      assert.equal((await post('disconnect')).status,202); assert.equal((await settled()).sharing,false);
      console.log('Simulación: conectar, enviar pregunta, consultar crónica ficticia, desconectar OK.');
    } else {
      assert.equal(typeof (await status()).sharing,'boolean');
      console.log('SDK oficial y almacenamiento protegido de Windows: arranque y estado OK. No se inició sesión.');
    }
  } finally {
    if (child.exitCode === null) { const exited = once(child,'exit'); child.kill(); await exited; }
  }
}
