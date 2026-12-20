# Auxiliar local del Oráculo

Este auxiliar manual es necesario solo para quien canaliza. Requiere Windows y Node 22+. Los demás jugadores pueden consultar y leer el historial sin instalarlo.

1. Desde la raíz del repo, descargar el DevKit oficial de OpenAI en node_modules/siwc-devkit-source. Ver https://github.com/openai/sign-in-with-chatgpt-devkit y su licencia no comercial. En ese checkout, usar el commit probado 0a36fefeb913055c8c7a1a29b63d82b96b2e841a y ejecutar npm ci --ignore-scripts --workspace @siwc/local --include-workspace-root y npm run build --workspace @siwc/local.
2. Desde la raíz, ejecutá `node tools/siwc-spike/server.mjs`. Dejá la terminal abierta. Copiá la URL privada que imprime y no la compartas.
3. En TaleSpire: **Nueva → Oráculo → Canalizar** (jugadores: **Nueva → Más → Oráculo**). Iniciá la canalización y pegá la URL local en el panel de conexión.
4. Autorizá tu cuenta en el navegador oficial de ChatGPT. Cuando vuelvas al Oráculo, tomá el turno si está libre o pedí el relevo. La sesión se mantiene en el auxiliar local; cada consulta requiere **Aceptar y responder**.

El auxiliar solo escucha en `127.0.0.1`. No expongas el puerto. No copies credenciales ni la URL privada a ningún chat. El paquete de mod.io no incluye Node ni el auxiliar.

Para probar sin iniciar sesión: `node tools/siwc-spike/smoke.mjs`.
