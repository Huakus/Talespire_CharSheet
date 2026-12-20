# Continuidad del rediseño de interfaz

Actualizado: 2026-12-13.
Leer este documento primero al continuar el rediseño. El usuario autorizó comenzar
la implementación y pidió que las próximas interacciones conozcan el siguiente
paso y cómo ejecutarlo. La implementación general está autorizada; respetar la
última indicación del usuario sobre revisar ejemplos y lineamientos antes de
aplicar nuevos cambios de presentación.

## Estado actual

### Prueba experimental de conexión con ChatGPT · 2026-12-18

La prueba está en Interfaz → Conexión con ChatGPT (experimental), con los controles y colores de la interfaz existente. Está plegada inicialmente y no modifica la navegación, las fichas ni Supabase. El auxiliar local sigue separado en tools. La revisión pendiente es recargar TaleSpire, comprobar la conexión simulada en el panel estrecho y después probar la autorización real y una única respuesta.


### Versión 1.0.49 y cambios desde 1.0.48 · 2026-12-13

Se genera a pedido del usuario la siguiente entrega local, 1.0.49. El punto
de comparación es la versión 1.0.48 en HEAD (`fbeb043`), sin repetir como nuevos
sus cambios de rendimiento, aprendizaje, historial, comercio o mascotas.

Incluye Contenido integrado del GM, estilos compactos compartidos, navegación
por encima de la identidad, detalle de combate simplificado, herramientas
retiradas y Nueva predeterminada para ambos roles. Se actualizan `manifest.json`,
README, changelog y `CHANGELOG_NEXT_COMMIT.md` en inglés. El texto completo está
en `CHANGELOG_1.0.48_TO_1.0.49.md`, incluido como `RELEASE_NOTES.md` en el ZIP.

El paquete se genera con `npm run package:modio`, que compila con
`--emptyOutDir=false --manifest`. Sólo incluye los 31 recursos del manifiesto
actual; no incorpora compilaciones antiguas retenidas para TaleSpire. Se
verifican 40 entradas, 124 referencias locales, igualdad byte a byte y CRC del
ZIP, ambas interfaces, licencia, notas y canales local/público existentes.
La huella de fuentes no cambia durante compilación y empaquetado.

Validación: pasaron 1.817 pruebas V2 en 194 archivos, sin fallos. Explorador
se ejecutó primero de forma aislada (15 pruebas); el resto pasó en conjunto
(1.802 pruebas en 193 archivos), evitando la contención observada en la entrega
anterior sin modificar límites en el código de pruebas. Pasaron TypeScript,
build, `git diff --check` e integridad del ZIP. Continúa el aviso conocido de
chunks grandes. Artefacto: `release/Talespire_CharSheet-1.0.49-modio.zip`;
SHA256 y comprobaciones en `release-1.0.49-validation.json`.

Siguiente tarea concreta: instalar/recargar 1.0.49 y revisar en TaleSpire
Contenido, navegación, asociación/edición directa y apertura de ficha desde
Combate, estados de consulta y una sola tarjeta expandida, a 320/440/640 px y
ambos temas. Luego continuar Notas compartidas/privadas y Campaña/Biblioteca.
La revisión visual en juego y con dos clientes sigue pendiente; no hay arreglo
confirmado del tablero vacío inicial. No se toca Toolset, `.localstorage/` ni
datos/esquema remoto. Los ZIP anteriores se conservan.

### Nueva predeterminada también para GM · 2026-12-13

Por indicación explícita del usuario, Nueva pasa a ser la predeterminada para
ambos roles. Se actualizan resolución de preferencia, etiqueta del selector,
prototipo canónico, README e instrucciones de continuidad. Se conservan las
elecciones explícitas existentes, incluidas las antiguas, separadas por rol.
«Predeterminada» ahora vuelve a Nueva también para GM. Recuperación a
Tradicional, guardado de borradores y protección de operaciones pendientes
mantienen el comportamiento existente. No se modifican preferencias del usuario
ni datos de campaña durante el desarrollo.

Validación: pasaron 77 pruebas en cuatro archivos (arranque, selector, carga de
vistas y prototipo offline), TypeScript y build con `--emptyOutDir=false
--manifest`, con el aviso conocido de chunks grandes. Se cubren GM/jugador sin preferencia,
elección explícita Tradicional, valores antiguos/inválidos, restablecimiento de
ambos roles, recuperación y guardas de borradores/dados.

Siguiente tarea concreta: recargar el symbiote con GM sin elección explícita y
comprobar que arranque Nueva; si ya hay una elección Tradicional, usar Interfaz
→ Predeterminada → Aplicar ahora. Continuar con la revisión visual de combate
y luego Notas compartidas/privadas del GM y Campaña/Biblioteca.

### GM: selección directa y detalle de combate · 2026-12-13

Se incorporan las correcciones del usuario tanto a Nueva como al prototipo
canónico. La maqueta todavía mostraba una lista inicial y controles de
condiciones de personaje que la aplicación ya había separado del combate.

- Personajes abre directamente la ficha, con selección por el combo de nombre.
  El prototipo agrega el submenú de ficha bajo la identidad. Combate no muestra
  selector de personaje, tampoco en el modo de consulta sin adaptador operativo.
- El detalle de cada participante expone asociación, edición de criatura o
  Abrir ficha sin pasar por Gestión ni por otro desplegable de asociación.
  Abrir ficha navega al personaje vinculado y enfoca su combo; se conserva la
  instancia del controlador GM y los borradores de nombres/iniciativas.
- El resumen de combate contiene identidad, CA, iniciativa y PG. Estadísticas
  adicionales y estados se consultan al expandir. Sólo un participante queda
  abierto; expandir otro colapsa el anterior y permite cerrar el último.
  La expansión no cambia el turno ni el orden nativos.
- Los personajes muestran condiciones y estadísticas de consulta, sin controles
  de PG/condiciones. Las criaturas conservan comandos compartidos de PG y
  estados. Se retira Defensas del combate; el catálogo de monstruos conserva
  sus reglas completas. Las pestañas propias de acciones/magia siguen disponibles.
- «Ensordecido activada» provenía de una notificación persistente de la maqueta,
  no de una condición global del GM. Navegar o cambiar de personaje limpia el
  aviso previo y conserva el historial de mensajes. Nueva también limpia sus
  mensajes locales al cambiar de sección/personaje.

Validación de esta iteración: 217 pruebas en ocho archivos, TypeScript y build
de producción con `--emptyOutDir=false --manifest` (aviso de chunks grandes).
Incluyen selección, navegación desde Shadow DOM, acciones visibles, consulta de
personajes, expansión exclusiva, conservación de borradores, comandos y avisos
anteriores; 53 casos del prototipo offline. La revisión visual
dentro de TaleSpire sigue pendiente. No se modifica `.localstorage/`, Toolset,
la base de datos ni el ZIP 1.0.48.

Siguiente tarea concreta: recargar Nueva y la maqueta y comprobar la selección
por combo, apertura de ficha desde combate, asociación/edición directa y el
acordeón con personajes y criaturas, a 320/440/640 px y ambos temas. Luego
continuar con Notas compartidas/privadas del GM y Campaña/Biblioteca.

### GM: navegación, herramientas retiradas y tarjetas compartidas · 2026-12-13

Por pedido del usuario, la navegación principal del GM queda por encima del
selector del personaje. Conserva Combate, Monstruos, Personajes, Contenido y
Notas. Se elimina Más del menú general del GM; Más del personaje y del jugador
mantiene las secciones de ficha existentes.

- Se retiran Checklist, Tablas, Viaje y salto, generador de PNJ, Referencias y
  Google Docs de ambas interfaces, junto con sus formularios, manejadores,
  estilos exclusivos y comandos de checklist. No se altera el catálogo de
  monstruos, los NPC de comerciantes ni las notas privadas del GM.
- La consulta remota excluye checklist en el servidor y el almacén descarta
  filas antiguas defensivamente. No hay serializador ni operaciones dedicadas
  de alta/borrado de checklist. Se conserva únicamente lectura de su formato
  histórico y campos de tablas/documentos en el esquema de campaña para
  mantener checksums e importación/exportación de archivos existentes.
  No se migran ni eliminan datos guardados.
- Contenido y Monstruos reutilizan la estructura compacta de las tarjetas del
  jugador: identidad desplegable, icono, franja lateral, colores semánticos,
  metadatos y controles alineados. Las dimensiones y estilos compactos se
  extraen a una hoja compartida, también aplicada a las tarjetas de Combate
  conservando sus controles, estados y jerarquía propios.
- El prototipo canónico refleja el orden del menú, las herramientas retiradas
  y las tarjetas. Su generador incorpora los estilos de tarjetas compartidos,
  evitando mantener otra copia manual del diseño.

Validación: 331 pruebas en 20 archivos, TypeScript y build de producción con
`--emptyOutDir=false --manifest`. Incluyen navegación por encima del selector,
comandos de catálogos/combate, borradores, filtros, formatos históricos,
fragmentos y consulta real del SDK con transporte simulado. El prototipo pasa
50 casos. Continúa el aviso de chunks grandes. La revisión visual quedó
limitada por el host del navegador no disponible y la detección de interacción
del usuario en Chrome; no se verificó el resultado visual dentro de TaleSpire.
No se modificaron Toolset, `.localstorage/`, esquema/RLS remoto ni el ZIP 1.0.48.

Siguiente tarea concreta: recargar y comprobar en TaleSpire el menú del GM por
encima del selector y las tarjetas en 320/440/640 px, ambos temas, incluyendo
crear/editar/clonar, preparar objetos, comerciantes y combate. La siguiente
adaptación es Notas compartidas/privadas del GM, seguida de Campaña/Biblioteca.
Las herramientas retiradas quedan fuera del plan. No exponer notas privadas a
jugadores; mantener comandos compartidos, borradores y dados pendientes.

### GM: Contenido integrado en Nueva · 2026-12-13

El usuario pidió continuar la adaptación del GM. Esta iteración cubre
Contenido: Conjuros, Objetos y Comerciantes. Se monta directamente en el área
principal, al igual que Combate y Monstruos, sin abrir los controles generales
en un diálogo. Se mantiene una sola instancia de `GmApp` al navegar.

- Nuevo presentador opcional `NextGmContent`, conectado a `GmToolsPanel`:
  conserva los editores completos y los comandos compartidos para crear,
  editar, clonar, marcar favoritos, preparar objetos y confirmar eliminaciones.
  Tradicional mantiene su presentación. No se cambian reglas ni persistencia.
- Tres listas con buscador, filtros combinables, cantidades `disponibles (total)`
  y prioridades/direcciones con los mismos componentes de Nueva. Preferencias
  por campaña y catálogo en el adaptador local; guardado agrupado y flush al
  cerrar/aplicar interfaz. No hay lecturas de campaña ni escrituras de contenido
  al buscar/filtrar. Se comparten estilos con las listas existentes.
- Tarjetas compactas con identidad, resumen pertinente, favorito y acciones
  por icono con texto accesible. Las reglas se construyen sólo al desplegar
  la tarjeta. Se conservan despliegues durante filtros, sin mostrar acciones
  de escritura para versiones antiguas de conjuros conservadas por fichas.
- Los cambios locales sustituyen sólo resultados, cantidades y controles del
  filtro; mantienen conectado el mismo buscador y la preparación de objetos.
  Los botones nuevos reciben sólo sus enlaces compartidos, sin duplicar los
  listeners de formularios o preparación. Se conserva scroll del criterio.
- Los borradores fallidos/invalidos y de preparación de objetos se conservan.
  Cambiar de catálogo con borrador pide guardarlo o cancelarlo y mantiene los
  campos; cambiar de interfaz sigue protegiendo borradores y dados pendientes.
  Se añadió captura/restauración de los campos crudos de preparación, también
  ante renders generales. El GM conserva las seis opciones activas del comerciante.
- El prototipo canónico offline incluye las mismas listas, filtros, favoritos
  y edición en la página con protección del borrador. Se regeneraron sus
  helpers/estilos compartidos, conservando los SVG existentes.

Validación: pasaron 297 pruebas en 17 archivos: catálogos GM, combate,
monstruos, editores compartidos, preparación de objetos, estado visual/estilos,
arranque y cambio de interfaz, jugadores, comercio, mascotas, rasgos y prototipo.
Se revalidaron después las ocho pruebas de Contenido. Incluyen filtro sin lectura
ni escritura de campaña, mismo buscador/foco/selección, cantidades cruzadas,
preferencias separadas, reglas construidas al desplegar, comandos sin listeners
duplicados, reintentos, borradores y confirmación de borrado. El prototipo tiene
49 casos, dos nuevos de catálogo/edición inline. Pasaron TypeScript y
`git diff --check` y el build con `--emptyOutDir=false --manifest`, que conserva
el aviso de chunks grandes. La revisión visual en TaleSpire y con dos clientes
reales sigue pendiente. No se modificaron Toolset, `.localstorage/`, tablas,
políticas ni el paquete publicado 1.0.48.

Siguiente tarea concreta: comprobar Contenido en TaleSpire en 320/440/640 px y
ambos temas: crear/editar/clonar cada tipo, marcar favorito, eliminar con
confirmación, combinar filtros y volver a un borrador tras una actualización.
Verificar la preparación de objetos y el inventario del NPC de un comerciante.
La siguiente adaptación GM es Notas: mantener separadas notas compartidas de
campaña y notas privadas del GM en una vista propia; continuar luego con
Campaña/Biblioteca. Las herramientas se retiraron en la iteración posterior.
No exponer notas privadas a jugadores.


### Versión 1.0.48 y changelog completo · 2026-12-13

A pedido del usuario se prepara la siguiente versión local, 1.0.48, con todos
los cambios pendientes. `manifest.json`, README y changelog principal quedan
actualizados. `CHANGELOG_1.0.46_TO_1.0.48.md` consolida la versión local anterior
y esta entrega; `CHANGELOG_NEXT_COMMIT.md` describe en inglés el diff actual,
distinguiendo las funcionalidades de 1.0.47 que ya estaban en HEAD.

El paquete `release/Talespire_CharSheet-1.0.48-modio.zip` usa sólo los 27
recursos del manifiesto Vite actual. Se comprobaron 36 entradas del ZIP,
121 referencias locales, igualdad byte a byte, licencia, documentación,
ambas interfaces y los IDs de comunicación local/público. TypeScript y
`npm run package:modio` pasaron; permanece el aviso conocido de chunks grandes.
Resultados completos y SHA256 en `release-1.0.48-validation.json`.

Validación: se ejecutaron 193 archivos y 1799 pruebas V2; pasaron 1798 en
la ejecución completa. El caso exhaustivo de 54 combinaciones del Cazador
alcanzó su límite existente de 15 s. Se repitió sin cambios todo el archivo
de Explorador de forma aislada y pasaron sus 15 pruebas. No se elevó su límite en el
código ni se cambiaron reglas para hacer pasar la suite. Todos los casos
quedaron comprobados entre ambas ejecuciones; el registro conserva el fallo
inicial y la revalidación. Pasaron también `git diff --check`, TypeScript,
build, integridad del ZIP y verificación del hash de fuentes tras compilar.

Siguiente tarea concreta: instalar/recargar 1.0.48 y revisar en TaleSpire los
recorridos de Conjuros, filtros, Más, comercio/botín y Combate/Monstruos del GM,
con borradores y dados pendientes. Falta revisión visual y con dos clientes
reales; el fallo del tablero vacío al primer ingreso no tiene arreglo confirmado.
No se tocaron `.localstorage/`, Toolset ni la base de datos.


### Más integrado al menú de secciones · 2026-12-13

Por pedido del usuario, Más expande las opciones secundarias hacia abajo en
la misma navegación. No cambia el contenido ni reconstruye buscadores al
abrirse/cerrarse. Elegir una sección colapsa las opciones; Escape también las
cierra y devuelve el foco a Más. La selección secundaria queda indicada en el
menú cuando se vuelve a expandir. Se aplica a jugadores y al personaje del GM.

- Se retira la pantalla intermedia de Más y el botón de volver de Rasgos,
  Progresión y Mascotas. Las ocho opciones usan el área principal de la ficha.
- Notas del personaje, Extras, Comerciantes, Editar ficha y Campaña se montan
  bajo demanda sin diálogo, minimizar/cerrar ni selector de sección duplicado.
  Se mantienen los controles Jugar/Editar de Notas y Extras y los comandos
  compartidos existentes. Los editores puntuales siguen siendo operaciones.
- Se conserva cada vista visitada por campaña, personaje y sección para
  retener campos y carritos al navegar. Se evitan montajes tardíos sobre otra
  sección y se liberan sus suscripciones al cerrar Nueva. Las respuestas
  confirmadas actualizan la ficha sin otra lectura de campaña. Un intercambio
  o carrito pendiente sigue impidiendo descartar operaciones al cambiar de interfaz.
- Prototipo canónico offline actualizado en el mismo archivo.

Validación: pasaron 273 pruebas en 11 archivos (Nueva, Tradicional,
comercio, mascotas, progresión, historial, GM y prototipo). Tras los ajustes
finales se revalidaron las 99 pruebas de juego/comercio y las 47 del prototipo.
Incluye conservar el mismo buscador al desplegar Más, abrir todas las secciones
en el contenido principal, recuperar el mismo campo sin guardar, preservar
borradores ante notificaciones y sincronizar la cabecera tras guardar desde
una sección. Pasaron TypeScript y el build con `--emptyOutDir=false --manifest`;
persiste el aviso de chunks grandes. Falta comprobar el resultado visual y el
teclado dentro de TaleSpire; las pruebas usaron campañas en memoria. No se
modificaron datos de `.localstorage/` ni el backend.

Siguiente tarea concreta: recargar el symbiote y comprobar Más en el menú del
jugador y del personaje del GM. Elegir cada opción, verificar el ancho del
contenido y volver a un borrador de Notas/Extras y a un carrito sin confirmar.
Los controles generales de campaña del GM conservan su recorrido independiente.


### Comerciantes: retiradas las interacciones sociales automáticas · 2026-12-12

El usuario pidió eliminar Persuadir, Intimidar, Hurtar, Asaltar e Implantar
pruebas porque se resolverán mediante roleo, y confirmó que también deben
retirarse los subsistemas propios de esas funciones.

- Se eliminaron de Nueva y Tradicional los botones, rutas de ejecución, pruebas
  preparadas, correlación y espera de dados comerciales, cálculo/desglose de CD,
  defensas CAR/PER del comerciante, reputación y sospecha automáticas, ajustes de
  comisión por resultados y límites de cantidad/peso para asaltos. Se retiraron
  las funciones de dominio, tipos, enlaces y estilos que sólo los sostenían.
- El modelo activo de comerciante tiene seis ajustes: disponibilidad, comprar/
  vender, permitir botín, comisión, fondos y estado del NPC. El editor y catálogo
  GM muestran esos ajustes y el inventario; se retiraron las secciones de pruebas,
  negociación/reputación y acciones delictivas.
- Se conservaron compras, ventas, carrito combinado, comisión sobre la diferencia,
  fondos, cantidades, filtros, descripciones, peso previsto, identificación y las
  verificaciones de transacciones existentes. Botín tiene un botón directo
  «Recoger objetos», sin el antiguo desplegable de otras interacciones ni saldos
  comerciales. Su permiso y condición de NPC inconsciente/muerto se mantienen.
- El antiguo camino de transferencias gratuitas para hurto/asalto se redujo al
  recorrido de botín. Se eliminó el segundo cálculo de precios por objeto y las
  ramas de transferencia/inventario que sólo usaban las acciones retiradas.
  Las tiradas normales de habilidades de la ficha continúan disponibles.
- Compatibilidad: el lector de contenido acepta campos sociales antiguos y el
  normalizador/serializador sólo produce los seis ajustes activos. El pequeño
  campo histórico `character.commerce.suspicionByMerchant` conserva su formato
  para checksums, exportaciones y persistencia fragmentada; no tiene lectores,
  cálculos ni actualizaciones de juego. No se migraron campañas ni se tocaron
  `.localstorage/`, tablas, políticas o RPC. Cambiar ese contenedor histórico
  alteraba el contrato de fragmentos; se preservó en vez de introducir migraciones.
- Se actualizó el prototipo canónico offline para quitar los mismos recorridos
  sintéticos, conservando intercambio combinado y recogida de botín.

Validación: se ejecutó la suite de 193 archivos. Detectó incompatibilidades del
formato histórico y expectativas de funciones retiradas, que se corrigieron.
Después pasaron 268 pruebas en 26 de los 27 archivos de revalidación; el archivo
GM restante tenía una expectativa antigua y sus 18 pruebas pasaron tras actualizarla.
También pasaron 99 pruebas específicas anteriores, el prototipo offline, TypeScript
y `git diff --check`. La revalidación incluye los archivos que fallaron en la
ejecución completa, persistencia de clases, exportación/importación, fragmentos,
identificación, contenido remoto, transacciones, errores y permisos de botín.
El build usa `--emptyOutDir=false --manifest`; persiste el aviso de chunks grandes.

Siguiente tarea concreta: recargar «Talespire CharSheet Code» y revisar la pantalla
reducida de comercio/botín. Verificar una compra/venta combinada y recoger un
objeto sin identificar. Si se continúa el rediseño, evaluar filas y resumen de
selección en el mismo prototipo, conservando las reglas y permisos actuales.

### Buscadores: conservar el campo y respetar el foco del usuario · 2026-12-12

El usuario confirmó que todo funciona mucho más rápido tras la entrega anterior,
pero informó que a veces no puede escribir en los buscadores. No se obtuvo aún
una pantalla concreta del fallo real. Se reprodujeron y corrigieron estas rutas:

- Con un editor abierto/minimizado, escribir en una lista reconstruía la ficha
  completa y reemplazaba su buscador. Los cambios locales ahora mantienen el
  campo nativo conectado también con editores abiertos. Si una tarjeta queda
  fuera de los resultados, su editor se conserva fuera de las tarjetas con el
  mismo borrador. Se registra el código de origen para reubicarlo correctamente.
- Terminar una operación o cerrar un editor después de un guardado pendiente
  devolvía el foco al botón original aunque el usuario ya estuviera escribiendo.
  El foco de cortesía sólo se aplica cuando no hay otro control conectado con
  foco, contemplando campos dentro de Shadow DOM. Las actualizaciones de
  catálogo conservan foco, texto y selección completa, incluida su dirección.
- El buscador del catálogo de equipo se reemplazaba por cada tecla. Ahora
  conserva el mismo campo y actualiza sólo resultados, mensajes y paginación.
  Al preservar editores en renders de la ficha se restaura únicamente el control
  que realmente tenía foco, no un campo de un editor oculto.

Validación: tres regresiones reprodujeron el fallo antes del arreglo (campo
reemplazado, foco robado al cerrar y foco perdido al actualizar contenido).
Pasaron **148 pruebas en cinco archivos**, y después dos regresiones adicionales
para editor de tarjeta filtrada y operación de equipo que termina mientras se
escribe. También se comprueba que filtrar no emita blur del buscador conservado.
TypeScript, `git diff --check` y build con `--emptyOutDir=false --manifest` pasaron.
No se cambiaron persistencia, comandos de juego ni datos de `.localstorage/`.

Siguiente tarea concreta: recargar «Talespire CharSheet Code» y comprobar escritura
continua en Conjuros/Equipo/Acciones y catálogo de equipo, también al terminar
un guardado con el editor minimizado. Si persiste, identificar el buscador exacto
y comprobar si pierde foco o si TaleSpire deja de enviarle teclas; los casos
automatizados verifican DOM/foco, no la captura nativa del teclado del juego.

### Recuentos cruzados, historial y consulta durante el guardado · 2026-12-12

- Cada opción del filtro muestra `disponibles (total)`: el primer número es
  blanco, sin paréntesis, y aplica la búsqueda y todos los otros criterios,
  excluyendo por completo la selección del propio criterio. El segundo conserva
  su estilo y total anterior sin filtrar. También se aplica a Todos, datos sin
  registrar y valores con cero coincidencias. No se deshabilitan las opciones
  por tener cero resultados; las entradas con varios valores no se duplican.
- El cálculo se comparte entre Conjuros, Equipo, Acciones, Rasgos, Monstruos y
  Comerciantes. Cada lista proporciona el mismo texto de búsqueda que utiliza
  para sus tarjetas, siempre sobre datos públicos. Sólo se cuentan los editores
  abiertos; las lecturas de cada faceta se reutilizan y no se ordena para contar.
  El prototipo canónico conserva el mismo comportamiento, autónomo y sintético.
- Nueva tiene Deshacer, Rehacer e Historial de esta sesión junto a la cabecera
  del personaje. `NextSessionHistory` envuelve la aplicación compartida utilizada
  por controles directos y editores. Registra hasta 30 operaciones confirmadas
  y 100 líneas de historial, en memoria, sin lecturas adicionales al registrar.
  Usa `restoreCharacterStates`, conserva las operaciones si falla el guardado,
  restaura transferencias entre personajes de forma atómica y rechaza revertir
  sobre cambios posteriores. No ofrece deshacer creación/eliminación de
  personajes ni estados mezclados con revisiones concurrentes del mismo personaje.
  Tampoco ofrece revertir parcialmente comercio con NPC, vínculos de miniaturas
  o iniciativa: esas operaciones tienen efectos fuera del personaje y necesitan
  un comando reversible que abarque todas sus partes.
  El historial no persiste al recargar y no incluye tiradas sin cambios guardados.
- Los editores de Nueva se abren dentro de la ficha, sin bloquear la navegación
  con un diálogo modal. Incluyen Minimizar/Expandir y estado de operación.
  Mientras se guarda se puede consultar otra sección/personaje y usar filtros;
  los campos afectados y las escrituras conflictivas siguen protegidos. Cambiar
  de vista no cierra el editor ni descarta su borrador, y cerrar no devuelve la
  selección a otro personaje si el usuario cambió su consulta mientras tanto.
- El puente de operaciones devuelve el snapshot confirmado por la aplicación.
  Nueva lo adopta sin una segunda lectura de campaña, descarta resultados más
  antiguos y conserva el estado de dados recibido después de la respuesta.
  Cerrar un editor de personaje tampoco vuelve a cargar el catálogo de campaña.
  No se cambiaron repositorios remotos, tablas, políticas ni el protocolo de
  confirmación/conflictos: no se presenta como guardado un cambio aún pendiente.

Validación: **219 pruebas en diez archivos** pasaron, incluyendo el prototipo
offline, integración de las listas, flujo real editor → deshacer → rehacer,
recursos directos, transferencia atómica, errores de guardado y rechazo de cambios
posteriores. Una prueba retiene el guardado con una promesa pendiente, navega,
filtra y cambia de personaje; conserva el mismo editor y comprueba que cerrar
no agrega ninguna lectura de campaña. Tras los ajustes finales pasaron de nuevo
117 pruebas de integración/historial y las seis pruebas de historial, incluida
una regresión adicional para no ofrecer una reversión parcial de comercio.
TypeScript, `git diff --check` y el build con `--emptyOutDir=false --manifest`
pasaron. Permanece el aviso de tamaño de chunks ya documentado.

Límites: falta validar tiempos y presentación dentro de TaleSpire. El cambio
permite consultar mientras espera la confirmación; no habilita escrituras
simultáneas incompatibles ni demuestra que la latencia real de 4–6 segundos
haya desaparecido. No se modificaron Toolset ni datos de `.localstorage/`.

Siguiente tarea concreta:
1. Recargar «Talespire CharSheet Code», comprobar `0 (7)` con filtros cruzados
   y probar Deshacer/Rehacer después de un cambio guardado.
2. Durante un guardado lento, minimizar, consultar otra sección y expandir;
   verificar que el borrador y el resultado se conserven.
3. Si persiste la demora, medir por separado comando, confirmación remota y
   render antes de cambiar persistencia o introducir una cola de escrituras.

### Bloqueo del juego después del filtro: eliminado el espejo nativo · 2026-12-12

El usuario confirmó que el bloqueo de seis segundos pasó a ocurrir inmediatamente
después de actualizar el filtro. La entrega anterior había desplazado el guardado
300 ms, pero seguía leyendo y reescribiendo el blob global nativo de TaleSpire.

- Se eliminó `talespire-list-preferences.ts`, incluida su cola de escrituras,
  reintentos y lectura del blob global al iniciar. `main.ts` entrega directamente
  las preferencias locales de la WebView a las vistas. Aplicar filtros, esperar
  el guardado diferido y ejecutar `flush` ya no accede al almacenamiento global
  nativo. El arranque tampoco espera esa lectura.
- Se utilizan las mismas claves locales por campaña, rol y lista que el adaptador
  anterior mantenía como respaldo. Las configuraciones ya guardadas localmente
  siguen disponibles; no se lee ni borra el antiguo blob global. Si sólo existía
  una copia nativa y se borró el respaldo local, se recuperan los filtros por
  defecto: se prioriza evitar esas llamadas al juego.
- Se conserva la persistencia local de consulta, selecciones, direcciones y
  prioridades al cerrar/reabrir, cambiar personaje y aplicar interfaz. No se
  cambiaron los comandos de juego ni el almacenamiento de campaña.

Validación: **146 pruebas en siete archivos** pasaron. La regresión de arranque
ofrece un `getBlob` global que nunca responde y un `setBlob` que falla si se usa:
la ficha inicia y guarda/restaura filtros sin llamar a ninguno. También se
verificaron preferencias por rol/campaña/lista, nueva instancia de Nueva,
filtros, GM y comercio. TypeScript, `git diff --check` y el build con
`--emptyOutDir=false --manifest` pasaron. La búsqueda de referencias no encuentra
accesos a `localStorage.global` en el código de ejecución.

Límite: se eliminó la ruta nativa que seguía ejecutándose después del clic; la
ausencia del bloqueo dentro de TaleSpire requiere confirmación del usuario tras
recargar. Las mediciones locales por fases de la entrega anterior siguen
disponibles. No se modificaron Toolset ni `.localstorage/`.

Siguiente tarea concreta:
1. Recargar «Talespire CharSheet Code», aplicar varios filtros y esperar unos
   segundos después de cada cambio. Comprobar que el juego continúe respondiendo.
2. Cerrar/reabrir el symbiote y verificar que se conserven los filtros locales.
3. Si persiste el bloqueo, obtener las mediciones de la WebView; no volver a
   introducir almacenamiento nativo para preferencias de presentación.

Las secciones siguientes conservan las entregas anteriores y sus límites.

### Filtros con demora fija y carga innecesaria de editores · 2026-12-12

El usuario informó unos seis segundos por cambio de filtro en Conjuros, Equipo
y Acciones, también en un personaje con pocas entradas. Esto no quedó explicado
por el benchmark anterior. Se priorizó el recorrido común de esas interacciones.

- Los filtros de las páginas individuales actualizan sólo el panel de criterios,
  el control de filtros y la lista. Conservan cabecera, navegación, buscador y
  hosts de juego; ya no recalculan/reconstruyen la pantalla general en cada clic.
  Los nodos de las tarjetas se siguen reutilizando. Los campos de conjuros que
  ya están enlazados no se configuran de nuevo al mover sus tarjetas.
- Se eliminó el guardado de las cuatro preferencias de listas de cada render.
  Los cambios se agrupan tras 300 ms de inactividad. Cerrar, aplicar interfaz o
  cambiar campaña fuerza su guardado con las protecciones existentes; las
  escrituras locales de listas con un valor idéntico se omiten. Las pruebas para
  las tres páginas comprueban actualización inmediata sin escritura de
  preferencias ni carga de campaña dentro del clic, y persistencia al guardar.
- `NextWorkspace` importa `BrowserApp` y su presentación sólo para operaciones
  que los necesitan. Abrir los editores específicos de conjuros, acciones,
  inventario, rasgos o descanso deja de cargar anticipadamente el controlador
  completo y la vista de creación de personajes: unos **555 KB** menos de JS
  en ese recorrido, medidos sobre las dependencias estáticas del build. No se
  eliminaron sus comandos compartidos; siguen disponibles bajo demanda.
- El manifiesto deja de pedir los extras `icons` y `fonts` de TaleSpire. El
  código usa sus propios SVG y fuentes de sistema/Georgia y no consume
  `ts-icon-*` ni `OptimusPrinceps`. Se conserva `colorStyles`.
- Se guardan hasta veinte mediciones anónimas de filtrado en
  `window.__talespireFilterTimings`: captura de estado, render, restauración,
  total síncrono y demora hasta el próximo frame. No contienen personajes,
  datos de campaña ni telemetría. Los casos lentos dejan un aviso en consola.

Validación: **251 pruebas en 15 archivos** pasaron, incluyendo comandos y dados
pendientes, preferencias por rol/campaña, filtros, conservación de DOM y foco,
GM, comercio, aislamiento de estilos y el prototipo offline. El test de build
comprueba que los editores específicos no importen estáticamente `BrowserApp`
ni la vista del creador. TypeScript, `git diff --check` y
`npm run build:v2 -- --emptyOutDir=false --manifest` pasaron. Continúa el aviso
de chunks grandes.

Límite: **no se reprodujeron ni se midieron los seis segundos dentro de
TaleSpire**. El puerto local de depuración no respondió. El benchmark sintético
no sustituye esa medición, y no se atribuye la demora a una causa confirmada.
No se modificaron Toolset ni `.localstorage/`.

Siguiente tarea concreta:
1. Recargar el build y repetir los filtros en las tres páginas con pocos y muchos
   elementos. Comprobar selección múltiple, orden, foco, campos y cierre/reapertura.
2. Si persisten los seis segundos, habilitar la depuración de symbiotes y obtener
   `JSON.stringify(window.__talespireFilterTimings)` después de reproducir el
   problema. Si el trabajo síncrono es corto y el frame demora, perfilar la
   WebView/puente nativo; si domina render/restauración, perfilar esa fase concreta.
3. Continuar separando creación/progresión y fallback de equipo del arranque.
   Esos recursos aún tienen uso y no se deben borrar por su nombre o antigüedad.
   Los catálogos GM y comerciantes conservan sus recorridos de actualización y
   necesitan su propia medición si muestran la misma demora.

Las secciones siguientes conservan las mediciones y entregas anteriores.

### Rendimiento: reutilización de DOM, lectura local y preparación de catálogos · 2026-12-12

El usuario autorizó aligerar el symbiote priorizando velocidad. Esta iteración
atiende el trabajo repetido y parte de la preparación inicial, sin cambiar la
presentación ni las reglas de juego.

- Acciones, Conjuros y Equipo conservan los nodos de las tarjetas durante la
  búsqueda y los cambios de filtros. Se insertan referencias pequeñas en el
  HTML nuevo y se recolocan los mismos elementos, conservando campos y
  despliegues incluso al ocultar y volver a mostrar una tarjeta. Las operaciones
  y los datos de juego invalidan tanto HTML como nodos; navegar y cerrar libera
  las referencias. Durante esos filtros se reutiliza también la proyección del
  personaje y se evita la restauración cuadrática de campos de inventario.
- `decodeCampaignEnvelope` reutiliza sólo el último texto validado, hasta cinco
  millones de caracteres. Guarda el resultado normalizado como texto y devuelve
  un objeto independiente en cada lectura. Cualquier diferencia en el contenido
  vuelve a pasar checksum, migración y validación; los fallos no se almacenan.
  `BlobCampaignRepository` relee siempre el almacenamiento y, si el blob es
  idéntico, evita también volver a validar su contenedor. Al guardar se mantienen
  la lectura actual, el control de conflictos y la verificación tras escritura.
  Reduce lecturas repetidas de repositorios locales que usan este decodificador;
  no implica una mejora medida de peticiones remotas. La primera lectura conserva
  todo el trabajo de validación y añade la serialización del resultado reutilizable.
- Las fuentes de conjuros y sus correcciones se combinan al compilar. La receta
  original está en `phb-spells-source.ts`; `phb-spells.ts` consume
  `phb-spells-runtime.json`. Se mantienen los 456 conjuros y todos los alias
  anteriores. Monstruos utiliza la tabla pequeña de nombres, sin importar otra
  copia de los textos completos de traducción. Las pruebas comparan todo el
  catálogo contra la receta y comprueban que las fuentes queden fuera del build.
- Las plantillas de equipo del creador se vinculan y validan al solicitarlas,
  una sola vez por entrada. Enumerar sus claves o preparar el catálogo de compra
  ya no construye las 237 fichas completas. Se mantienen precios, identidades
  españolas, reglas y referencias de compra.

Mediciones sintéticas reproducibles (mismo equipo, fuera de TaleSpire):

| Trabajo | Antes | Después |
| --- | ---: | ---: |
| Filtrar 120 conjuros con 456 referencias de campaña, mediana de 10 búsquedas en Happy DOM | 163 ms | 78–85 ms |
| Decodificar repetidamente una campaña local de 3,88 MB sin cambios | 137–150 ms | 6–7 ms |
| JavaScript inicial minificado sin comprimir, antes de elegir interfaz | 3,37 MB | 3,05 MB |
| JavaScript para abrir Nueva, sin paneles operativos adicionales | 3,72 MB | 3,40 MB |

`npm run benchmark:runtime` reproduce las pruebas de uso con datos sintéticos en
memoria y guarda `.tmp/runtime-benchmark.json`. No impone umbrales de tiempo en
la suite normal. El repositorio de blobs con un store sintético tarda 7–8 ms
en lecturas repetidas; no se midió su latencia nativa ni un antes comparable.
Las cifras se conservan en `runtime-performance-2026-12-12.json`.
`npm run build:v2` y `npm run dev:v2` regeneran automáticamente
el catálogo de conjuros; al editar fuentes durante desarrollo, ejecutar
`node scripts/update-runtime-spell-catalog.mjs` o reiniciar el servidor.

Validación: **191 archivos y 1776 pruebas V2** pasaron en la ejecución completa.
Después del ajuste del contenedor de blobs pasaron **11 pruebas en tres archivos**,
incluidas las regresiones adicionales de escritura fallida y conflicto externo.
Se comprueban catálogos, alias, equipo canónico, aislamiento de lecturas,
corrupción, DOM conservado e invalidación. TypeScript, el benchmark reproducible,
`git diff --check` y el build con `--emptyOutDir=false --manifest` pasan; continúa
el aviso de chunks grandes. Falta medir en TaleSpire real, incluyendo memoria,
listas extensas, dos clientes y operaciones con dados pendientes. No se editaron
Toolset ni `.localstorage/`.

Siguiente tarea concreta:
1. Recargar y comprobar búsqueda/filtros en listas extensas, desplegar una tarjeta,
   cambiar niveles/cantidades, ocultarla y volver a mostrarla. Actualizar desde
   otro cliente y verificar que disponibilidad y controles se reconstruyan.
2. Perfilar el hilo de la WebView en Ficha, Combate y contenido GM. Medir por
   separado proyección, reconstrucción del DOM, sincronización y red; las cifras
   de Happy DOM no incluyen layout/pintado ni el coste real de TaleSpire.
3. Separar las dependencias de creación/progresión del arranque y diferir los
   catálogos grandes que sigan entrando por imports de reglas. El fallback de
   equipo aún está incluido en el JavaScript inicial; esta entrega difiere su
   preparación, no la descarga. Mantener paridad de reglas y el test del build.

Las secciones siguientes conservan las entregas anteriores del mismo día.

### Aprender conjuros y respuesta de los filtros en Nueva · 2026-12-12

Se atendieron los dos problemas señalados por el usuario: faltaba un acceso
claro al aprendizaje fuera de la progresión y filtrar repetía trabajo costoso.

- Conjuros ofrece **Aprender conjuros**, que abre directamente el catálogo de
  aprendizaje, sin anteponer ajustes de lanzamiento ni la lista de conocidos.
  Para personajes con libro de mago presenta los conjuros de su nivel que no
  están en el libro, origen (texto ajeno, notación propia o pergamino), coste
  de materiales y horas con la reducción de escuela del motor existente.
  Utiliza `CampaignApplication.wizardAction` con `kind: copy`: descuenta moneda,
  registra la copia, exige la prueba del pergamino y el libro disponible, y
  conserva la lista preparada. Después se prepara desde el acceso ya existente.
  Otros personajes conservan el alta manual mediante el comando compartido.
- El editor de magia del mago también usa copia al libro al añadir, para evitar
  crear un conocido manual separado de su libro. Los perfiles pendientes se
  guardan o conservan con sus validaciones y conflictos antes de copiar. Un
  fallo de persistencia conserva selección y comprobación para reintentar.
- Los filtros compartidos construyen sólo el editor de criterio abierto; al
  cerrar el panel conservan su anclaje accesible sin crear opciones ocultas.
  Búsqueda y selección descartan entradas antes de calcular sus criterios;
  ordenar evalúa los criterios posteriores sólo si hay empate, una vez por
  entrada. La información personal del conjuro se reutiliza dentro de la pasada.
- Acciones, Conjuros y Equipo reutilizan el HTML de tarjetas durante cambios
  exclusivamente de filtros. Una actualización de juego, navegación u operación
  invalida esa caché; se comprueba expresamente que gastar espacios retire los
  controles que ya no se pueden usar. Se conservan foco, selección, despliegues
  y campos visibles durante la búsqueda y los cambios de criterio.
- El prototipo canónico refleja el acceso y una copia sintética con materiales
  y comprobación de pergamino. Los helpers locales de filtros se regeneraron
  desde la fuente compartida; sigue offline, con el sprite de SVG existente.

Validación: **198 pruebas en 11 archivos** verificadas, con repetición de los
tres archivos afectados por los ajustes finales. Incluyen aprendizaje/copia/preparación, fallos y reintentos,
invalidez por libro ausente, aprendizaje manual, caché e invalidación por datos
remotos, filtros con 400 entradas, preferencias, arrastre, prototipo, monstruos,
comerciantes, rasgos, equipo y ejecución. TypeScript y build con
`--emptyOutDir=false` pasan; continúa el aviso conocido de chunks grandes.
No se modificaron Toolset ni `.localstorage/`. El host de navegador no está
disponible: quedan pendientes revisión visual y medición de latencia real en
TaleSpire, además de las comprobaciones con dos clientes.

Siguiente tarea concreta:
1. Recargar el symbiote y probar Conjuros → Aprender conjuros con un mago:
   copiar texto ajeno y un pergamino, comprobar monedas/historial, preparar y
   lanzar; revisar también fondos insuficientes, reducción de escuela y libro
   ausente, a 320/440/640 px y en ambos temas.
2. Medir búsqueda y cambios de criterio en listas extensas reales; combinar
   filtros, ordenar y limpiar. Confirmar que una actualización remota de espacios,
   inventario o preparación actualice disponibilidad y tarjetas sin perder foco.
3. Si queda demora, perfilar por separado proyección pública, reconstrucción del
   DOM y consulta del GM antes de introducir paginación o más cachés. Mantener
   comandos compartidos y la invalidación por datos de juego en las regresiones.

Las secciones siguientes conservan el historial anterior.

### Monstruos alineado con Conjuros y Objetos del jugador · 2026-11-29

Se revisó la entrega anterior contra las vistas reales del jugador. Monstruos
ya no presenta el buscador, los filtros agrupados y las tarjetas heredadas:
utiliza los componentes compartidos de listas de Nueva.

- Buscador y botón Filtros en una sola fila. Criterios con selección múltiple,
  Todos/Ninguno y estado parcial, cantidades por opción, dirección independiente
  y prioridad por arrastre, tacto, teclado o controles de Antes/Después. Nombre
  desempata y los datos sin registrar quedan al final. Incluye favoritos, VD,
  tipo, tamaño, alineamiento, CA, PG, magia, defensas, origen y etiquetas.
- Preferencias con `runtime.listPreferences`, igual que el jugador: por perfil,
  rol y campaña. Se conservan consulta, despliegue de filtros, selecciones,
  direcciones y prioridades. Migra las preferencias de la entrega anterior
  cuando todavía no existe una configuración nueva; respeta los VD fraccionarios.
- Estilos de criterios y tarjetas extraídos a dos hojas compartidas; Conjuros,
  Objetos y Monstruos consumen las mismas reglas. Paleta Nueva heredada, foco
  visible, controles táctiles y adaptación al ancho del contenedor.
- El nombre despliega directamente la ficha. La tarjeta concentra tipo/tamaño,
  VD/CA/PG/velocidad y magia por iconos, favorito/edición directos y menú para
  clonar/eliminar. Elimina el encabezado redundante de catálogo y el segundo
  acceso «Ficha». Rasgos, Acciones, Pruebas, Magia y Defensas se consultan por
  pestañas, conservadas por criatura y campaña.
- Se construye sólo el contenido de la ficha abierta y su pestaña seleccionada.
  Los editores de criterio se construyen sólo cuando se abren. Los controles de
  tirada se obtienen sin generar una segunda ficha completa. El buscador conserva
  foco y selección del cursor; las actualizaciones conservan despliegues, modos,
  niveles de magia, borradores y las protecciones de dados pendientes existentes.
- Arrastre y cierre de filtros compartidos corregidos para hosts Shadow DOM:
  los clics internos no cierran el editor y el tacto consulta su superficie local.
- Prototipo canónico actualizado en el mismo HTML, con criterios compartidos,
  tarjetas compactas, pestañas y operaciones sintéticas. El script de actualización
  lee ahora la hoja compartida de filtros y sigue generando un HTML offline.

Validación: **203 pruebas en 11 archivos**, todas pasaron. Incluye 9 de Monstruos,
6 de arrastre y 45 del prototipo, además de preferencias, filtros, jugador,
combate GM, workspace y aislamiento de estilos. Comprueban orden numérico,
selección múltiple, ausencia de escrituras de campaña al filtrar, persistencia
mediante el adaptador proporcionado, carga de contenido al abrir, foco del
buscador y operaciones existentes. TypeScript, `git diff --check` y
`npm run build:v2 -- --emptyOutDir=false` pasaron. Permanece el aviso conocido
de chunks grandes. La revisión visual y táctil real dentro de TaleSpire sigue
pendiente; no se validó con dos clientes reales.

Siguiente tarea concreta:
1. Revisar Monstruos con catálogo extenso a 320/440/640 px y ambos temas;
   comprobar distribución de iconos, pestañas, menús, filtros y editor.
2. Reordenar y combinar criterios por ratón, tacto y teclado dentro de TaleSpire;
   reiniciar el symbiote y comprobar las preferencias del mismo perfil/campaña.
3. Editar mientras se actualiza la cola desde otro cliente; navegar con dados
   pendientes, resolver/retirar y aplicar interfaz. Continuar después con las
   otras vistas GM pendientes manteniendo los componentes compartidos.

Las secciones siguientes describen entregas previas; este bloque es el estado
vigente para Monstruos.

### GM: Monstruos como sección independiente en Nueva · 2026-11-29

Monstruos tiene una entrada propia en la navegación principal de Nueva. Se monta
directamente en la página y sale del submenú Contenido de Nueva, que comienza en
Conjuros. Tradicional conserva sus accesos y presentación. No cambian las
predeterminadas ni las elecciones locales de interfaz por rol.

- Catálogo compacto con búsqueda, favoritos, filtros agrupados y orden por
  nombre, VD o PG. Se conservan localmente búsqueda, filtros, favoritos, orden
  y preferencia de descripciones entre sesiones; no se escriben en campaña.
- Cada entrada muestra identidad, tipo/VD, origen, etiquetas y CA/PG/velocidad/
  tamaño por iconos. Ficha despliega pruebas y salvaciones, pasivas, sentidos,
  idiomas, rasgos, acciones, reacciones, legendarias, magia y defensas.
  Reutiliza los presentadores de criaturas: SVG oficiales, tooltips, CD con
  tipo de salvación y colores semánticos del daño. Conserva modo de tirada,
  nivel superior de conjuro y despliegues durante actualizaciones.
- Crear, editar, clonar, favoritos y eliminación confirmada siguen usando los
  comandos de catálogo de `GmApp`. El editor conserva todos los campos,
  secciones plegables, validación, borradores y recuperación ante fallos.
  El presentador opcional no duplica lógica de guardado ni el controlador GM.
  Cambiar de sección con un borrador abierto conserva el editor y explica
  que hay que guardarlo o descartarlo. Los tooltips se limitan a su host y se
  liberan al alternar presentadores, sin referencias duplicadas.
- Usa la paleta heredada de Nueva en el host compartido con Combate. Los
  campos del editor y sus paneles usan superficies neutras; se adaptan por
  ancho del contenedor y mantienen áreas táctiles y foco de teclado.
- Las tiradas genéricas de criaturas se correlacionan y bloquean aplicar
  interfaz hasta resultado o retirada de la bandeja. Navegar conserva el
  controlador, la suscripción nativa y los dados pendientes.
- El HTML canónico offline incluye Monstruos independiente, consulta de ficha,
  indicadores de salvación/daño y edición sintética; reutiliza el sprite actual.

Validación: **198 pruebas en 9 archivos**, incluidas **7 nuevas de Monstruos** y
una nueva del prototipo (44 casos en ese archivo). Cubren comandos compartidos,
persistencia, errores y borradores, fórmulas de magia, dados nativos pendientes,
una sola instancia GM y regresiones de combate/interfaz/workspace/mascotas. TypeScript,
`git diff --check` y build con `--emptyOutDir=false` pasaron. Continúa el aviso
conocido de chunks grandes. Pendiente revisión visual y uso real en TaleSpire;
las pruebas de DOM no sustituyen esa comprobación.

Siguiente tarea concreta:
1. Revisar Monstruos en TaleSpire a 320/440/640 px, claro y oscuro; comprobar
   filtros desplegables, tooltips, editor, matriz de defensas y listas extensas.
2. Crear/clonar una criatura con rasgos y magia, guardar y recargar; comprobar
   preferencias, edición desde Combate y actualización de perfiles asociados.
3. Con dos clientes, actualizar combate mientras hay un borrador; resolver y
   retirar dados tras navegar. Aplicar interfaz debe esperar guardado/descarte
   y resultado/retirada. Continuar después con las vistas GM aún sin migrar.

Las secciones siguientes conservan el historial de iteraciones anteriores.

### Colores de Combate GM alineados con Nueva · 2026-11-29

El usuario pidió usar la paleta de Nueva. El host aislado de GM redefinía los
tokens de fondos/textos con la paleta verde de Tradicional, y el presentador
copiaba el acento inline de esa vista. Ahora el host hereda fondos, textos,
bordes y acentos de la interfaz Nueva que lo contiene; el combate deja de copiar
el estilo de `.gm-shell`. La herencia prevalece sobre los tokens antiguos también
en claro, sin duplicar valores de paleta. Los colores funcionales de PG, daño y
características conservan sus reglas compartidas. El prototipo ya utilizaba la
paleta gris de Nueva y no necesitó cambios.

Validación: las pruebas de combate Nueva, build de interfaces y estado visual
GM pasaron **15/15** en tres archivos; TypeScript y el build con
`--emptyOutDir=false` pasaron. Permanece el aviso conocido de chunks grandes.
La revisión visual real de ambos temas continúa pendiente; próximos pasos de
Combate GM al final. No se modificaron comandos ni preferencias guardadas.

### GM: combate operativo integrado en Nueva · 2026-11-29

El usuario pidió comenzar la adaptación de GM por Combate, manteniendo la
funcionalidad actual y aplicando iconos, jerarquía y distribución compacta.

- Combate ya monta el controlador GM en la página principal de Nueva; se eliminó
  el paso por el botón de abrir otro panel. Muestra turno activo, ronda, cantidad
  de participantes y conexión. La cabecera del personaje queda en Personajes
  para no confundir su identidad con la del combatiente consultado. La variante
  de consulta sin adaptadores conserva su comportamiento anterior.
- Cada tarjeta muestra posición nativa, nombre, CA e iniciativa directa, barra
  de PG/temporales, iconos de estados y datos tácticos. La recomendación de
  posición por iniciativa se conserva; consultar o tirar no mueve la cola ni
  cambia el turno de TaleSpire. Actualizar e ir al turno están a mano; limpiar
  iniciativas e historial se agrupan en opciones.
- Al desplegar un participante aparecen Estado, Pruebas, Acciones, Magia y
  Gestión según sus capacidades. PG de criaturas abre Estado y enfoca cantidad;
  daño, curación, temporales, condiciones y asociación usan los comandos
  existentes. PG y condiciones de personajes siguen gestionándose en su ficha.
- Pruebas/salvaciones y tarjetas de acciones/magia reutilizan los presentadores
  de mascotas y los motores comunes, con icono/modificador, reglas desplegables,
  CD y colores de daño. El lanzamiento a nivel superior mantiene perfil,
  combatiente y elección. Modos y publicación de resultados conservan sus
  controles compartidos y sus advertencias; no se automatizan costes de magia.
- `GmCombatPresentation` es opcional en `GmApp`; Tradicional conserva su diseño.
  El workspace de Nueva reutiliza una sola instancia GM, moviendo el mismo host
  entre Combate y los paneles de contenido/herramientas. Evita duplicar listeners
  de iniciativa, polling, resolución de dados y restauración de miniaturas.
  La carga se comparte, descarta anclajes obsoletos y libera suscripciones al cerrar.
- Se conservan pestaña, despliegues y campos por combatiente, con claves de
  campaña. Los nombres e iniciativas sin guardar bloquean aplicar interfaz;
  pueden guardarse en Gestión o descartarse explícitamente desde opciones sin
  modificar el combate. Se conserva el aviso incluso si sale de la cola su
  destinatario. Los resultados nativos pendientes mantienen su controlador al
  navegar; limpiar iniciativas invalida el resultado tardío por época.
- El prototipo canónico se actualizó en el mismo HTML: controles dentro de la
  tarjeta seleccionada, estado del turno, iniciativa sintética, iconos y pestañas.
  Sigue offline con los SVG existentes y no altera la cola real.

Validación: **249 pruebas en 14 archivos**, todas pasaron. Incluyen **8 pruebas
nuevas** de combate operativo y **2 nuevas** del prototipo (43 casos en ese
archivo), combate nativo, concurrencia/identidad, workspace, mascotas, rasgos,
comerciantes y separación de estilos. Se actualizó la regresión GM de
`next-live.test.ts` al montaje directo; el escenario GM de rasgos selecciona su
personaje desde Personajes. La espera del primer uso de recurso permite hasta
10 segundos para la carga bajo demanda, igual que otros paneles; no se cambió
la configuración permanente de Vitest. El presentador y estilos de combate GM
se cargan sólo al necesitarlos. TypeScript, `git diff --check` y
`npm run build:v2 -- --emptyOutDir=false` pasaron; permanece el aviso conocido
de chunks grandes. La revisión visual sigue pendiente: el host del navegador
está indisponible. No se comprobó esta entrega con dos clientes reales. No se
editaron Toolset, `.localstorage/`, base de datos ni preferencias por rol.

Siguiente tarea: validar el combate integrado en TaleSpire a varios anchos/temas,
con personajes, criaturas, mascotas y miniaturas sin asociar; comprobar el único
controlador al navegar y las protecciones de borradores/dados. Pasos al final.
La administración de contenido y los editores GM conservan sus vistas actuales.

### Comerciantes: interfaz compacta de intercambio en Nueva · 2026-11-29

El usuario pidió una interfaz de comerciantes con los lineamientos aplicados a
las demás vistas. Se implementó en el panel de comercio accesible desde Más y
Equipo, también al abrir la ficha de un personaje desde el GM en Nueva.

- `NextMerchants` organiza la lista de tiendas y el intercambio con selector de
  comerciante, estado del NPC, comisión visible, Comprar/Vender, saldos previstos,
  tarjetas compactas y revisión del carrito. El panel abre enfocado en comercio,
  sin el selector heredado de secciones ni la gestión general del personaje.
- Los objetos muestran icono, nombre, existencias, valor base y cantidades; la
  regla completa y capacidades quedan desplegables. Reutiliza las vistas públicas
  de inventario, descripciones y contratos de controles del controlador compartido.
  Los datos de objetos sin identificar no entran en tarjetas, búsquedas ni filtros.
- Búsqueda, filtros combinables y prioridades arrastrables/de teclado usan los
  helpers comunes. Se guardan mediante el adaptador de preferencias local por
  rol, campaña, comerciante y lista de compra/venta. Los filtros propios de equipo
  no restringen silenciosamente el inventario del comerciante.
- Compra y venta mantienen sus selecciones simultáneamente, incluso al filtrar
  o cerrar/reabrir el panel en la sesión. La revisión conserva la comisión sobre
  la diferencia, fondos de ambos lados y peso previsto del motor existente. Se
  permite revisar un carrito sin fondos, con confirmación deshabilitada y motivo.
- Trato/pruebas y otras interacciones se despliegan bajo demanda. Persuadir,
  intimidar, hurtar, asaltar, implantar y saquear conservan sus reglas y permisos.
  Las tiradas preparadas muestran modos e inspiración compartidos, con iconos de
  bloqueo; la dificultad y sus componentes permanecen consultables.
- `MerchantPresentation` permite a `BrowserApp` conservar comandos y enlaces de
  juego, mientras Nueva reorganiza la presentación. Tradicional conserva su
  disposición. Se bloquearon envíos repetidos y cambios de interfaz con carritos,
  intentos preparados o dados pendientes; cerrar normalmente el panel conserva
  el carrito. La correlación permite retirar un dado nativo; resultados duplicados
  no ejecutan otra vez la resolución en curso. Se mantienen los costes y las
  transacciones compartidas existentes.
- Se conservan despliegues, foco y cantidades al actualizar stock; las selecciones
  se limitan a existencias actuales. La revisión recibe foco al abrir y lo devuelve
  al control de origen al cerrar. Los listeners, arrastre y tooltips se liberan.
- El prototipo canónico refleja el flujo compacto con filtros, carrito combinado,
  comisión, fondos insuficientes y estados del comerciante, siempre sintéticos y
  offline. No se añadieron nombres al sprite de iconos.

Validación: **227 pruebas en 10 archivos** pasaron, incluidas **9 nuevas** de
comercio real en Nueva y **2 nuevas** en el prototipo (**41/41** en ese archivo).
Se verificaron intercambio, fallos/repetición de guardado, stock remoto, privacidad,
preferencias tras reiniciar, modos de dado, retirada/resultado nativo y saqueo.
TypeScript pasó; el build usa `npm run build:v2 -- --emptyOutDir=false` y mantiene
el aviso conocido de chunks grandes. No se editaron Toolset, `.localstorage/`,
base de datos ni políticas de interfaz por rol. No hubo revisión visual: el host
del navegador está indisponible. No se probó con dos clientes reales de TaleSpire.

Siguiente tarea concreta: revisar el comercio a 320/440/640 px en ambos temas,
con stock y saldos actualizados desde otro cliente, y comprobar teclado, tooltips,
carrito combinado, dados nativos y guardado remoto. Los pasos están al final.
La administración de comerciantes del GM sigue usando su editor de contenido
existente; su próxima revisión debe conservar borradores, NPC asociado e inventario.

### Ficha de mascota compacta y coherente con la ficha principal · 2026-11-28

El usuario señaló que la presentación de mascotas no respetaba la iconografía,
el aprovechamiento del espacio ni la estructura del resto de la interfaz.

- El mismo panel en Nueva y Tradicional usa ahora un selector compacto de
  mascota, edición por icono y menú de gestión para combate, miniatura y borrado.
  PG, CA, iniciativa directa y velocidad comparten una franja; pulsar PG abre
  cantidad, daño, curación y temporales. Condiciones y modos quedan cerca.
- Ficha, Acciones, Rasgos y Magia separan lectura y uso. Características y
  salvaciones muestran los mismos iconos y modificadores que la ficha principal;
  puntuaciones y nombres completos quedan en etiquetas accesibles y tooltips.
  Las pestañas admiten flechas, Inicio y Fin. Las reglas se despliegan por tarjeta.
- Ataques y magia muestran dados compactos, colores comunes de daño y salvación
  con icono, característica y CD cuando el texto del ataque lo indica
  explícitamente. Se conservan las reglas completas y el motor compartido de
  conjuros, incluidos avisos, fórmulas y lanzamiento a nivel superior.
- El editor agrupa combate y características, con reglas y opciones avanzadas
  inicialmente plegadas. No cambia campos, comandos ni persistencia de campaña.
  Se conservan borradores, pestaña por mascota, despliegues de lectura, cantidad
  de PG y nivel de conjuro durante navegación/actualizaciones del panel.
- El prototipo canónico refleja selector, franja de valores, gestión, pestañas,
  modificadores y editor compacto; sigue siendo sintético, offline y con los
  SVG oficiales existentes. No se añadieron nombres al sprite.

Validación: **173 pruebas en 7 archivos** pasaron, incluyendo mascotas,
aplicación, navegación, interfaz, prototipo y separación de estilos del build.
Se añadieron tres regresiones de controles PG, teclado/dados accesibles y
conjuros a nivel superior con CD/color de daño. Tras el último ajuste del editor
del prototipo, sus **39/39** pruebas volvieron a pasar. TypeScript pasó.
El build usa `npm run build:v2 -- --emptyOutDir=false`; mantiene el aviso conocido
de chunks grandes. No se modificaron Toolset, `.localstorage/` ni la base de datos.
No hubo revisión visual: el host de acceso al navegador está indisponible.
La comprobación real en TaleSpire con jugador/GM sigue pendiente.

Siguiente tarea: revisar esta estructura a 320/440/640 px en ambos temas y
roles; comprobar que PG/gestión no se recorten, tooltip/teclado funcionen y
se conserve el borrador durante actualizaciones. Continuar los pasos de combate
y dados nativos al final del documento.

### Mascotas propias con ficha y participación en combate · 2026-11-28

El usuario pidió una sección para crear mascotas desde animales o monstruos,
darles nombre, editar sus características, incorporar rasgos y usarlas en combate.

- Nueva incorpora Más → Mascotas, también desde Personajes del GM. Tradicional
  incorpora la pestaña Mascotas y monta el mismo controlador. Un compañero vivo
  puede actuar aunque su dueño esté a 0 PG; a 0 PG propios se bloquean sus dados
  y se conserva la curación.
- `NextPetsPanel` permite buscar por nombre/tipo en el bestiario de la campaña,
  elegir una base y editar una copia propia, o crear una criatura personalizada.
  Nombre, CA, PG máximos, iniciativa, velocidades, seis características,
  salvaciones, habilidades, defensas, sentidos, idiomas y conjuración tienen
  controles editables. Rasgos, acciones, reacciones y acciones legendarias usan
  el editor de entradas compartido; se pueden añadir y quitar con el tiempo.
  Los textos y ajustes del catálogo permanecen intactos.
- La ficha operativa incorpora PG/temporales, condiciones, pruebas, salvaciones,
  iniciativa, dados de ataques/daño/efectos y conjuros mediante los helpers y el
  adaptador de dados compartidos. Cada mascota conserva sus modos temporales o
  fijados. Tirar daño no consume un modo reservado para el próximo d20. Como
  en las criaturas del GM, los costes de conjuros/recargas descritos en reglas
  siguen siendo asistidos; no se inventa automatización de recursos.
- `PetApplication` mantiene la copia dentro de los extras existentes, con
  origen en `statBlock.pet`, y un identificador de perfil propio que referencia
  personaje y extra. Las copias antiguas del bestiario con bloque reconocido
  también se muestran. No se cambiaron las tablas ni el esquema persistido de
  combatientes; el perfil nunca se publica como contenido del bestiario.
- Integrar crea una entrada de monstruo en el combate activo, sin duplicarla.
  El GM resuelve su definición desde la copia del personaje y usa sus controles
  normales: turno, iniciativa, PG, condiciones, defensas, acciones y magia.
  Las modificaciones de PG/condiciones hechas desde cualquier lado se conservan
  en la mascota, también al restaurar el estado GM y al salir del combate.
  La miniatura puede vincularse sin apropiarse de otras fichas; si ya aparece
  como criatura sin asociar se reutiliza su entrada. La cola y el orden nativos
  se administran en TaleSpire, igual que para las demás criaturas.
- Los dados de iniciativa viajan con correlación, combatiente, combate y época,
  sin confundirse con la iniciativa del dueño. Cambiar de sección no pierde el
  destinatario. Un resultado tardío no reemplaza una iniciativa asignada ni se
  aplica después de cambiar/limpiar el combate. Un fallo de registro permite
  reintentar sin volver a tirar. Aplicar interfaz espera estas operaciones;
  los borradores inválidos o en conflicto permanecen en el panel y exigen
  recarga explícita para descartarse.
- El prototipo canónico muestra creación, nombre, atributos, rasgos y despliegue
  sintéticos en la misma página offline, con iconos oficiales ya embebidos.

Validación: **18 casos nuevos** entre aplicación de mascotas, interfaces y
prototipo; incluye persistencia fragmentada, dados nativos, reintento de
registro, miniaturas y GM. La suite completa cubrió **186 archivos y 1730
pruebas**: 185 archivos/1729 casos pasaron en paralelo; una prueba anterior de
las 54 combinaciones de Cazador agotó su límite de 15 segundos con cuatro
workers. La repetición aislada de `ranger-builder.test.ts` pasó **15/15**, sin
editar la prueba ni cambiar la configuración permanente. Pasaron TypeScript,
`npm run build:v2 -- --emptyOutDir=false` y `git diff --check`. El test del build
verifica que Actual y Nueva siguen precargando sus estilos por separado; el
build conserva el aviso conocido de chunks grandes. No se modificaron datos
de `.localstorage/`, Toolset ni la base de datos. No se comprobó esta entrega
visualmente ni dentro de TaleSpire con dos clientes reales.

Siguiente tarea concreta: verificar el flujo completo de mascotas en TaleSpire,
con jugador y GM, ambos temas y distintos anchos. Pasos al final; continuar
también las revisiones pendientes de rasgos, progresión e iniciativa anteriores.

### Rasgos, recursos y progresión propios de Nueva · 2026-11-28

El usuario pidió plegar Rasgos en el resumen e implementar estas vistas con los
criterios ya aplicados a acciones, magia, equipo y descansos.

- El resumen agrupa los rasgos en un desplegable inicialmente cerrado. Guarda
  la elección local por rol, campaña y personaje; no modifica la ficha. Incluye
  acceso a la lista completa y conserva el acceso a recursos frecuentes fuera
  del desplegable.
- Más → Rasgos y recursos y Más → Progresión abren páginas dentro de Nueva,
  con retorno a Más y sin el selector de paneles heredado. También están
  disponibles desde Personajes del GM y se pueden consultar con 0 PG.
- `next-traits.ts` presenta reglas desplegables, grupo, contadores disponibles,
  recuperación y estado del efecto. Usa los filtros comunes, con búsqueda,
  orden de criterios y selección locales por rol/campaña, persistidos por el
  adaptador de preferencias que usa TaleSpire. Los efectos y la recuperación
  manual de recursos propios usan `upsertTrait`/`setTraitUsed`; gastar usos y
  las operaciones de clase mantienen los comandos y controles compartidos.
  Los recursos de clase se abren en su contexto, dentro de la tarjeta.
- El editor propio `NextTraitEditor` permite crear/editar grupos y rasgos,
  contadores, recuperación, efecto y modificadores personales. Los objetivos
  conocidos se eligen con nombres en español; conserva valores antiguos que no
  reconoce. Las reglas y contadores vinculados a clase son referencias de
  lectura; sus efectos y modificadores personales siguen siendo editables.
  Quitar contenido requiere confirmación dentro del editor. Validar, cerrar o
  elegir otra entrada guarda por los comandos compartidos; un borrador inválido
  permanece abierto. Los cambios remotos conservan el borrador y exigen recarga
  explícita para descartarlo. Se liberan las suscripciones al cerrar.
- `NextProgressionPanel` carga bajo demanda la proyección compartida del
  historial: decisiones, beneficios, sustituciones, rasgos adquiridos/mejorados
  o retirados, magia y aprendizaje registrado fuera del tutorial. Incorpora PX,
  búsqueda, salto por nivel, abrir/cerrar todos y estados de carga/error/vacío.
  No escribe la campaña ni inventa historia para fichas sin tutorial. Subir de
  nivel usa el asistente existente y sus requisitos, sin editar el pasado.
- Las páginas conservan lectura y foco al recibir cambios. No se sustituyeron
  los comandos de descansos, resoluciones de dados, clases ni los valores de
  interfaz por rol. El único prototipo canónico refleja los nuevos recorridos
  con datos sintéticos, filtros locales y edición validada, sin nuevos iconos
  ni dependencias de red.

Validación de esta iteración: **250 pruebas en 13 archivos**, TypeScript,
`npm run build:v2 -- --emptyOutDir=false` y `git diff --check` pasaron. Incluyen
14 pruebas nuevas de rasgos/progresión operativos y dos recorridos nuevos del
prototipo; también regresiones de clases/recursos, filtros locales, tutorial e
interfaces. El build genera un chunk independiente para el historial y mantiene
el aviso conocido de chunks grandes. La revisión visual se intentó dos veces con
el controlador del navegador, pero devolvió `GetCursorPos failed: Acceso denegado
(0x80070005)`; no se obtuvo captura. Tampoco se probó esta iteración dentro de
TaleSpire ni con dos clientes reales. No se modificaron `.localstorage/`, Toolset
ni la base de datos.

Siguiente tarea: revisar estas vistas en TaleSpire con jugador y GM, en ambos
temas y anchos de 320/440/640 px. Pasos concretos al final; permanecen pendientes
las revisiones reales de iniciativa, notas, equipo y descansos anteriores.

### Iniciativa como tirada directa de la ficha · 2026-11-28

El usuario pidió tirar desde «INIC» con los controles habituales y eliminar la
sección independiente. En Nueva ese valor era un `div`, sin acción de dado.

- «INIC» es ahora un botón accesible con foco, tooltip del modificador y estado
  deshabilitado durante el envío y con 0 PG. Mantiene el diseño compacto y
  devuelve el foco al terminar. PG conserva acceso a curación con 0 PG.
- Usa el comando de iniciativa compartido con Tradicional: estadística
  proyectada, modo propio/de clase, ventaja/desventaja manual e inspiración
  armada. También usa el helper compartido de dados por condiciones. Los modos
  temporales se consumen tras enviar correctamente; los fijados permanecen.
  Si falla el envío, se conservan el modo y la inspiración para reintentar.
- Eliminados el acceso de Más, la opción del selector y el panel independiente
  con envío manual. Se conservan las respuestas automáticas de estadísticas al
  GM y el registro de iniciativa por personaje, combate, época y correlación.
  Un resultado tardío mantiene su destinatario aunque se cambie de personaje;
  no sobrescribe una iniciativa ya asignada ni se aplica a una época distinta.
- Cambiar de interfaz comprueba también el controlador de tiradas directas
  aunque nunca se haya abierto un panel. Espera escrituras de resultados y
  bloquea el cambio mientras quede un dado nativo pendiente; resolverlo o
  retirarlo de la bandeja libera la comprobación. Cerrar un panel conserva su
  comportamiento habitual y los borradores siguen usando el guardado común.
- El prototipo canónico ya mostraba este botón y el flujo sintético compartido.
  Se añadió una regresión de iniciativa, inspiración y modos sin navegación;
  no se crearon maquetas ni se añadieron iconos.

Validación: TypeScript y **225 pruebas en 12 archivos** pasaron, incluyendo
Nueva operativa, Tradicional, iniciativa/combate, entregas nativas, descansos,
convivencia de interfaces y prototipo offline. Pasaron también
`npm run build:v2 -- --emptyOutDir=false` y `git diff --check`. El build conserva
los assets anteriores e informa el aviso conocido de tamaño de chunks. No se
probó esta iteración dentro de TaleSpire ni se hizo revisión visual en navegador.

Siguiente revisión: recargar el symbiote y tirar desde INIC con modos temporales,
fijados e inspiración. Con dos clientes, comprobar la iniciativa del combatiente
original al cambiar de personaje antes del resultado; probar retirar el dado y
cambiar de interfaz. Pasos completos al final. Siguen pendientes las revisiones
visuales de notas, equipo y descansos de las entregas anteriores.

### Predeterminada por rol y cambio inmediato controlado · 2026-11-27

El usuario pidió Tradicional para GM y Nueva para jugadores por defecto, con
elección disponible en cualquier momento. Esto sustituye el valor global de
Actual; `AGENTS.md` refleja el nuevo criterio vigente.

- `main.ts` resuelve el rol nativo antes de cargar la presentación y su CSS:
  GM → `classic`, jugador → `next`. El navegador de desarrollo es jugador.
- Las preferencias locales se separan por rol (`interface-version:gm` y
  `interface-version:player`). Se respeta una elección explícita antigua hasta
  elegir otra para ese rol. «Predeterminada» restablece el valor del rol, sin
  heredar la elección antigua. Cambiar como jugador no cambia la elección del GM.
- El control superior Interfaz ofrece Predeterminada, Tradicional y Nueva.
  Seleccionar prepara la elección; «Aplicar ahora» usa el guardado de la vista
  y recarga sólo si es seguro. Bloquea interacciones durante la comprobación.
  Un fallo de guardado, resolución pendiente o formulario manual modificado
  conserva la vista y la selección. Hay que guardar o descartar los borradores
  con sus controles antes de cambiar. Se comprueban también los borradores de
  contenido GM ocultos, iniciativas pendientes y fichas abiertas por el GM;
  se esperan escrituras y preferencias de filtros antes de navegar.
- «Volver a Tradicional» mantiene `?ui=classic`. Tras un fallo de arranque puede
  recuperar incluso sin almacenamiento; durante el juego usa las mismas
  comprobaciones. Aplicar normalmente retira ese parámetro y conserva el resto
  de la URL. El selector se habilita al terminar el arranque de la vista.
- El prototipo canónico muestra siempre un selector sintético con preferencias
  por rol. Aplicar el ejemplo no recarga ni cambia la aplicación real. Conserva
  iconos y tooltips locales; no se añadieron maquetas ni iconos.

Validación: **126 pruebas en cinco archivos** de selector, arranque, build real,
prototipo y operaciones de Nueva pasaron. Pasaron además **nueve pruebas de notas**,
incluida la comprobación de que formularios guardados de Actual no bloquean el
cambio. TypeScript y `npm run build:v2 -- --emptyOutDir=false` pasaron; sigue
el aviso habitual de chunks grandes. No hubo cambios de base de datos, datos de campaña,
`.localstorage/` ni Toolset. Las menciones previas a Actual por defecto global
se conservan como antecedentes.

Siguiente tarea concreta: recargar un GM y un jugador sin elección guardada y
comprobar Tradicional/Nueva. Si existe una elección antigua, usar Interfaz →
Predeterminada → Aplicar ahora para recuperar el valor del rol. Probar ambos
sentidos de cambio, nota sin guardar, editor de contenido GM, tirada pendiente,
ficha abierta por GM y recuperación tras fallo de módulo. La revisión visual
y dos clientes reales siguen pendientes; retomar también notas, equipo y descansos.

### Notas de jugadores compartidas por campaña · 2026-11-27

El usuario pidió crear, guardar y editar notas en la base de datos por cualquier
jugador, a nivel de campaña. Implementado sin convertir ni publicar las notas
personales existentes ni las notas privadas del GM.

- Nueva tiene una sección principal «Notas» para jugadores y GM. Funciona sin
  personaje seleccionado y no depende de sus PG. En Actual, las notas de campaña
  aparecen primero en Notas; siguen debajo las personales. Una campaña vacía en
  Actual muestra también el panel si está conectada. El control GM conserva sus
  notas privadas y añade el mismo panel compartido.
- `CampaignPlayerNotesPanel` ofrece lista paginada, Nueva nota, título, texto y
  Guardar nota; cualquier miembro puede editar cualquier nota de su campaña.
  Conserva el borrador al cambiar de personaje/sección y ante errores; también
  el foco y la selección de texto si una actualización vuelve a dibujar la
  interfaz. Sus estilos viajan con el panel para funcionar en las vistas aisladas.
  Si otra
  persona guarda la misma nota, muestra su versión y mantiene el borrador local
  hasta una recarga/descarte explícitos. Tiene Actualizar además de Realtime con
  recarga al reconectar. No se añadieron borrado ni edición de notas privadas.
- `SupabaseCampaignPlayerNotes` se vincula al UUID remoto de la campaña en todas
  las rutas de arranque. Las escrituras usan revisión por nota y la creación
  conserva su UUID para reintentos; un acuse perdido no duplica la nota ni la
  edición ya guardada. No usa guardado de fichas, estado GM ni `.localstorage/`.
  En modo local el panel explica que necesita conexión a la base de datos.
- La migración `20261127031723_campaign_player_notes.sql` está aplicada en el
  proyecto conectado. Tabla independiente con RLS, lectura/creación/edición para
  miembros, sin acceso anónimo ni borrado del cliente. Sólo se pueden enviar
  título/texto en las actualizaciones; un trigger `SECURITY INVOKER` registra
  revisión, fecha y usuario. Límites: título de 120 caracteres y texto de 20.000.
  Las notas se almacenan como texto y se escapan al mostrarlas.
- El prototipo canónico tiene Notas en la navegación, notas sintéticas compartidas
  entre personajes y estados de edición/conflicto/recarga. Conserva los SVG
  embebidos y funcionamiento offline; no incorpora acceso a Supabase.

Validación: **186 pruebas en ocho archivos** pasaron, incluidas las nuevas del
cliente, panel, Actual con/sin personaje, Nueva jugador/GM sin personaje,
prototipo, arranque y build de interfaces. Tras el ajuste de foco también pasaron
**72 pruebas en tres archivos** de notas, Nueva y prototipo; se solapan con las
anteriores y no deben sumarse. TypeScript y
`npm run build:v2 -- --emptyOutDir=false` pasaron; continúa el aviso habitual de
chunks grandes. El servidor de debug responde HTTP 200 con el panel nuevo.
`supabase/tests/campaign_player_notes.sql` pasó en la base real: edición por dos
jugadores, rechazo de revisión antigua y de metadatos manipulados, aislamiento
entre campañas, permisos y Realtime. La transacción se revirtió; una lectura
posterior confirmó cero campañas/notas de prueba persistidas. Reutiliza cuatro
identidades registradas y no crea cuentas. Advisors sin hallazgos nuevos para
notas; los avisos previos del proyecto siguen sin cambios. No se modificaron
datos de campaña del usuario, `.localstorage/` ni Toolset. Actual sigue por
defecto y la elección de interfaz sigue siendo local.

Siguiente tarea concreta: recargar Nueva → Notas y probar dos jugadores reales:
crear, editar la nota ajena, cambio concurrente con borrador abierto, desconectar
y reintentar, reconectar y recibir cambios. Revisar 320/440/640 px, ambos temas,
teclado/táctil, y el acceso de Actual y control GM. La verificación de navegador
y clientes nativos sigue pendiente; no se afirma inspección visual. Retomar luego
la revisión de inventario y descansos detallada en las entradas siguientes.

### Sintonización accesible en inventario y pociones compactas · 2026-11-26

El usuario no encontraba cómo sintonizar desde el inventario y pidió ocultar el
selector de receptor detrás de una acción cuyo nombre no sugiera organización.

- El editor propio incorpora «Equipo y sintonización» antes de los datos del
  objeto: Equipar/Guardar y Sintonizar/Desintonizar, estado actual y contador de
  sintonizaciones sobre tres. Explica que hay que equipar primero y cuándo se
  alcanzó el límite. Guarda primero los cambios personales pendientes y usa
  `NextEquipmentRuntime`, que delega en los comandos compartidos existentes.
  Conserva restricciones de clase/equipo, conflictos y bloqueo por uso pendiente;
  no muestra controles para objetos sin identificar. Las tarjetas de Equipo
  conservan su acceso directo a sintonización.
- Los consumibles de curación muestran «Beber» y un desplegable «Dar a…», cerrado
  inicialmente. Dentro aparecen «Personaje al alcance» y «Dar». El receptor sólo
  se necesita al dar la poción. «Beber» fija explícitamente al portador, incluso
  si quedó otra persona elegida en el desplegable. Un receptor vacío se rechaza
  antes de tirar o consumir la dosis. Se conservan las resoluciones por resultados
  reales y el comando atómico de consumo y curación del receptor.
- El prototipo canónico refleja controles de equipo dentro del editor y pociones
  con selección plegada y resultados sintéticos. Sus estilos se sincronizan con
  `scripts/update-ui-prototype-equipment.mjs`, manteniendo SVG locales y modo
  offline. No se agregaron iconos ni nuevas maquetas.

Validación de esta iteración: pasaron **150 pruebas en seis archivos** de Nueva,
prototipo, inventario, curación y resolución de equipo. Incluyen las 101 pruebas
iniciales de Nueva y prototipo; no sumar los totales. TypeScript y
`npm run build:v2 -- --emptyOutDir=false` pasaron; continúa el aviso habitual de
chunks grandes. El servidor de debug devuelve HTTP 200 para ambos paneles
actualizados. No se modificaron `.localstorage/` ni Toolset;
Actual sigue por defecto y la elección de interfaz sigue siendo local.

Siguiente tarea concreta: recargar Nueva y probar Equipo → Gestionar →
Equipar/Sintonizar, quitar sintonización y el límite de tres objetos. Revisar
«Beber» y «Dar a…» a 320/440/640 px, ambos temas y teclado/táctil. Con dos clientes
reales, confirmar tirada de curación, consumo único y rechazo si cambia el
receptor. Sigue pendiente la revisión visual/nativa de descansos de la entrada
siguiente; los límites de acceso al navegador registrados allí no se resolvieron
en esta iteración.

### Descansos con preparación y Dados de Golpe integrados · 2026-11-26

El usuario aprobó integrar la curación con Dados de Golpe dentro del descanso
corto y revisar los efectos antes de completar ambos descansos. Nueva usa un
panel propio (`NextRestPanel`); elegir corto/largo ya no modifica la ficha.

- Corto: muestra una hora, recursos recuperables y curación opcional. Cada dado
  se tira por separado; espera el resultado correlacionado y suma Constitución,
  con mínimo cero por dado y el mínimo de Duradero cuando corresponde. Permite
  decidir después de cada resultado si gastar otro. La vista previa muestra los
  PG y dados resultantes; no permite seguir tirando al alcanzar los PG máximos.
- «Completar descanso corto» envía los resultados al comando compartido
  `short-rest.hitDiceRolls`. El dominio valida cantidad/resultados y guarda
  curación, gasto de dados y recuperación en una única revisión. Sin dados
  también se puede completar. Forma Salvaje conserva su restricción sobre los
  dados de la ficha base. Actual conserva sus controles y comandos anteriores.
- Largo: muestra ocho horas, recuperación de PG, mitad de dados máximos (mínimo
  uno), espacios, recursos y demás contadores que cambian. No ofrece tiradas.
  «Completar descanso largo» aplica el comando existente. El tiempo transcurrido,
  requisitos narrativos y límite de un descanso largo por 24 horas siguen siendo
  confirmación de la mesa, sin temporizador ni nueva automatización de calendario.
- Retirar dados permite reintentar; resultados repetidos, ajenos o tardíos se
  ignoran. Un fallo de guardado conserva las tiradas. Cambios en la ficha bloquean
  la aplicación hasta descartar la preparación; una escritura confirmada cuyo
  acuse se pierde no se vuelve a aplicar. El cierre espera operaciones y exige
  completar o descartar las tiradas preparadas. No hay persistencia de la
  preparación ante recarga forzada.
- El prototipo canónico refleja elección, previa, tirada/resultado sintético y
  confirmación sin operaciones reales. Mantiene los SVG embebidos y modo offline;
  `scripts/update-ui-prototype-recovery.mjs` sincroniza los estilos del panel.

Validación: **226 pruebas en 12 archivos** de descansos, Nueva, prototipo y
regresiones de clases pasaron. Tras los últimos ajustes también pasaron las
**39 pruebas en dos archivos** del panel y del prototipo (incluidas en las
anteriores; no sumar los totales). TypeScript y
`npm run build:v2 -- --emptyOutDir=false` pasaron. Continúa el aviso habitual
de chunks grandes. El servidor de debug responde HTTP 200 con el panel nuevo.
El acceso de navegador informó «The browser access host is unavailable»; el
intento de interacción nativa informó «coordinate input geometry is unavailable»
y la captura no correspondió al navegador. No se certifica revisión visual ni
tiradas reales en TaleSpire. No se modificaron `.localstorage/` ni Toolset.
Actual sigue por defecto y la elección de interfaz sigue siendo local.

Siguiente tarea concreta: recargar Nueva y revisar Descansar a 320/440/640 px,
ambos temas y teclado/táctil. En TaleSpire probar corto sin dados, varios dados
con resultados reales, retirada/reintento, límites de PG/dados, largo con mitad
de dados, cierre pendiente y cambio concurrente de ficha desde otro cliente.
Verificar también Forma Salvaje y mínimos de Duradero. Continuar después con
la revisión de equipo y editores detallada en la entrada del 2026-11-23.

### Objetos operativos, editor propio y nombre censurado · 2026-11-23

El usuario aceptó los lineamientos propuestos para objetos y pidió aplicarlos,
añadiendo que los nombres sin identificar sólo dejen visible el 10 % de sus
letras. Nueva incorpora controles directos de equipo y un editor de inventario
propio; no monta el formulario de objetos de Actual.

- La tarjeta distingue cantidad, reserva de cargas, usos de cada capacidad,
  equipado, sintonizado y activo. Equipar/guardar y sintonizar usan los comandos
  compartidos, con sus restricciones y proyecciones existentes. Los consumibles
  muestran sus operaciones pertinentes. Monedas y comerciantes siguen separados.
- Las capacidades ordinarias se resuelven mediante `NextEquipmentRuntime`.
  Espera resultados reales correlacionados, permite reintentar tras retirar
  dados y no repite las tiradas al reintentar una escritura fallida. Ataque y
  daño conservan su secuencia y la cruz registra el coste al finalizar sin daño.
  Retirar los dados de daño después de un ataque no habilita un descarte gratuito.
- Curar consume la dosis y actualiza al receptor en la misma operación después
  de recibir la curación. Los consumibles con objetivo conservan sus comandos
  atómicos. Si el objeto o receptor cambió durante las tiradas, no aplica un
  coste o efecto a ese nuevo estado; conserva los resultados y ofrece descartar
  explícitamente la resolución sin aplicar. El cierre controlado exige terminar
  los usos pendientes; la recuperación de intentos tras recarga forzada no existe.
- Armas y conjuros concedidos por objetos reutilizan los controles y ejecuciones
  de Acciones/Conjuros. Las capacidades marcadas para Acciones usan el mismo
  controlador de objetos y participan de sus filtros; cambiar de sección no
  inicia otro uso. Se bloquean gestión y cambios incompatibles mientras hay una
  resolución pendiente. Los eventos cruzan también la carga diferida de Nueva.
- Los controles específicos contemplan última carga y posible consecuencia,
  recuperación por evento, alimento, paquetes, estudio, vuelo, núcleo, canalización,
  efectos persistentes y conjuros almacenados. Reutilizan las reglas existentes;
  el almacenamiento conserva las estadísticas originales y no cobra otro espacio.
  Las capacidades pasivas quedan como consulta; los costes que ya eran asistidos
  se identifican como registro manual, sin fingir automatizar su descripción.
- `NextEquipmentEditor` permite cantidad, grupo y notas personales mediante
  `setInventoryPersonalSettings`, cuyo esquema estricto rechaza reglas ajenas.
  Los objetos vinculados al catálogo/reglas son de consulta. «Crear objeto propio»
  y «Modificar definición propia» son accesos explícitos y acotados. El catálogo
  añade copias al inventario sin modificar la referencia. Hay búsqueda, listas
  por bloques de 40, validación, conservación de borrador ante conflicto y cierre
  que espera las escrituras. No hay navegación al editor antiguo por otro panel.
- Las transferencias usan el comando atómico existente con revisiones de origen
  y destino. Conservan las reservas restantes y desactivan equipo, sintonización,
  efectos/capacidades y estados de vuelo/núcleo del destinatario. Se rechaza
  transferir parte de una pila con recursos o efectos individuales para no
  duplicar contadores. Las cantidades con estado individual tampoco se editan
  como pilas simples.
- `unidentifiedItemView` censura el nombre conservando `floor(letras / 10)`
  letras iniciales, con asteriscos en el resto y espacios conservados. Los nombres
  de menos de diez letras quedan totalmente censurados. La proyección es estable
  y no sobrescribe el original; elimina también alias previos, reglas, recursos
  y notas de la presentación oculta. Filtros, búsqueda, títulos y editor de Nueva
  reciben datos públicos. Actual jugador usa la misma censura; el GM conserva
  sus controles de identificación. Identificar vuelve a mostrar el nombre real.

El único prototipo canónico contiene el editor propio, incorporación de una
referencia sintética y creación de un objeto propio por personaje; su uso espera
«Recibir resultado de ejemplo» antes de gastar. Se conservan las operaciones
sintéticas, los tooltips locales y los **106 SVG oficiales embebidos**.
`node scripts/update-ui-prototype-equipment.mjs` sincroniza estilos de flujo y
editor sin crear otros HTML. No se editaron `.localstorage/` ni Toolset; Actual
sigue por defecto y la elección de interfaz sigue siendo local.

Validación: pasaron **218 pruebas en 17 archivos** de Nueva, inventario, armas,
curación, consumibles, cargas, conjuros almacenados y prototipo. Con las últimas
protecciones pasaron **126 pruebas en seis archivos**; otra comprobación de
inventario, vuelo, canalización y recursos, junto al prototipo, pasó **63 pruebas
en seis archivos**. Estas comprobaciones se solapan; no representan toda la suite
V2. Typecheck y `npm run build:v2 -- --emptyOutDir=false` pasaron; continúa el
aviso habitual de chunks grandes. La revisión mediante control de navegador no
pudo continuar: el inventario de superficies devolvió «The browser access host
is unavailable». No se afirma revisión visual ni tiradas reales en TaleSpire.

Siguiente tarea concreta: recargar Nueva y probar equipo/sintonización, capacidad
con ataque-daño/cruz, curación a otra ficha, última carga, recuperación y
transferencia. Comprobar nombres censurados en tarjeta, filtros, editor y título,
y que identificar restaura el nombre. Revisar el editor con una referencia,
un objeto propio, borrador inválido y conflicto remoto; verificar almacenamiento,
vuelo/estudio y efectos en curso. Medir 320/440/640 px, ambos temas, teclado/táctil
y dos clientes con resultados nativos. Mantener el alcance y las reglas existentes.

### Acciones por resultados y editor propio de Nueva · 2026-11-23

El usuario pidió aplicar a Acciones los mismos lineamientos de juego, diseño y
edición que a Conjuros. Las tarjetas empiezan en Ataque, Daño o Usar según la
acción. Después de recibir el ataque aparecen Daño y una cruz para finalizar
como fallo. Enviar dados a la bandeja no completa la acción: se espera el
resultado correlacionado de la última tirada. Retirar los dados permite
reintentar; eventos repetidos o atrasados no vuelven a completarla. Las acciones
sin tiradas se completan con Usar. El modelo de acciones no define un coste
propio: este flujo no inventa gasto de turnos, cargas ni otros recursos.

La resolución comparte el motor genérico con conjuros y delega las tiradas en
los comandos existentes. Conserva modos de tirada, inspiración, modificadores y
efectos de armas. Crítico, 20 natural y Hoja Fásica aparecen al resolver daño
cuando corresponden; su selección se conserva mientras se esperan resultados
y al retirar los dados para reintentar. Los controles usan colores semánticos y
una disposición compacta; búsqueda y filtros conservan la fila compartida.
Una actualización de resultado recibida durante la recarga de la ficha tiene
prioridad sobre la respuesta anterior del comando, tanto en acciones como en
conjuros. El cierre controlado exige terminar las resoluciones pendientes.

«Editar acciones» abre `NextActionEditor`, con controlador y estilos propios,
sin iniciar BrowserApp ni montar el editor de Actual. El acceso a Acciones
se retira también del selector de los paneles genéricos.

- Ajustes personales: característica, competencia, bono extra de ataque,
  modificador de daño y modo de tirada, con vista previa proyectada.
- Acciones vinculadas a objetos: sus reglas son de consulta. Un comando
  estricto sólo permite modificar los ajustes personales; no cambia nombre,
  dados, descripción, vínculo ni equipo. Las fuentes no identificadas se ocultan.
- Acciones propias: se pueden añadir y quitar. Sus datos se reúnen en un
  desplegable, conservando propiedades existentes que no pertenecen al formulario.
- Búsqueda con foco conservado y listas por bloques de 40. El formulario valida
  enteros, nombre, categorías y expresiones de dados antes de escribir.
- El cierre espera las escrituras y guarda el borrador válido. Ante errores o
  cambios remotos conserva los campos y exige resolver el conflicto; no pisa
  silenciosamente la revisión de otro cliente. Libera sus listeners al cerrar.

El único prototipo canónico refleja el juego y editor con acciones sintéticas
por personaje, sin tirar dados reales ni escribir campañas. El script
`node scripts/update-ui-prototype-actions.mjs` mantiene sus estilos acotados e
idempotentes. Se regeneraron los 105 SVG oficiales embebidos; sigue abriendo
offline con tooltips locales.

Validación acumulada de esta iteración: **262 pruebas en 19 archivos** sobre
Nueva, comandos personales, motor de resolución, prototipo, filtros, armas y
reglas de clase. Tras los últimos ajustes pasaron nuevamente **106 pruebas en
cinco archivos**. Typecheck y `npm run build:v2 -- --emptyOutDir=false` pasaron;
el build mantiene el aviso habitual de chunks grandes. No se ejecutó toda la
suite V2 ni se comprobó esta entrega visualmente dentro de TaleSpire, con dados
reales o dos clientes. La revisión visual y esas integraciones siguen pendientes.

Siguiente tarea concreta: recargar Nueva y comprobar Ataque → resultado →
Daño/cruz, daño directo y Usar; revisar crítico/20 natural/Hoja Fásica y retirar
los dados antes de reintentar. Abrir el editor propio, guardar ajustes de una
acción vinculada sin alterar su regla y crear/quitar una propia. Comprobar
borradores inválidos, cambios remotos y cierre durante escritura. Revisar
320/440/640 px, ambos temas, teclado/táctil y dos clientes. Actual sigue por
defecto, la elección es local y no se editaron `.localstorage/` ni Toolset.

### Editor propio de magia del personaje en Nueva · 2026-11-23

El usuario pidió simplificar la edición de conjuros, limitarla a capacidades
personales y conocidos, y utilizar una interfaz propia de Nueva. «Editar
conjuros» abre ahora `NextSpellEditor`, con su controlador y CSS, dentro del
contenedor de Nueva. Ese acceso no inicia `BrowserApp`, no monta sus formularios
ni carga la hoja de estilos de Actual. La ruta de conjuros también se retira
del selector de secciones de los paneles genéricos para no volver a su editor.

Alcance implementado:

- Lanzamiento: característica general (o automática), bonos adicionales de
  ataque y CD y vista previa de los valores proyectados compartidos.
- Espacios personales: máximos y gastados de N1–N9. Primero se muestran los
  niveles con espacios; «Otros niveles» permite configurar los vacíos sin
  ocupar toda la altura inicial. El formulario valida enteros, valores no
  negativos y gasto no mayor al máximo. Los espacios/cargas de objetos no
  se convierten en espacios personales.
- Un solo «Guardar cambios» guarda parámetros y espacios con un nuevo comando
  compartido `setSpellcastingProfile`, una única mutación/revisión y validación
  completa antes de persistir. Se conservan conocidos, definiciones, datos
  de clase, restauraciones, favoritos y preferencias de presentación.
  El esquema del comando rechaza campos de definición ajenos al perfil.
- Conocidos: lista compacta con nivel, regla de consulta desplegable y Quitar
  para referencias ordinarias. «Añadir del catálogo» permite buscar y filtrar
  por nivel, con las referencias oficiales y de campaña existentes. Añadir
  copia la referencia al personaje sin modificar el catálogo; no permite
  crear o editar nombre, daño, descripción ni otras reglas del conjuro.
  El buscador conserva el foco y ambas listas muestran más resultados por
  bloques de 40 para no desplegar catálogos completos al abrir.
- Los conjuros vinculados a clase, origen u objetos se identifican como tales;
  su gestión sigue perteneciendo al origen y conserva las restricciones
  actuales. No se añaden rutas alternativas a progresión, preparación o libro
  de mago. Los conjuros de objetos sin identificar permanecen ocultos.
- No hay controles de lanzar, preparar, recursos de clase, favoritos, personajes
  ni navegación de otras secciones dentro de este editor. Preparar conjuros y
  los lanzamientos de juego conservan sus accesos separados.
- El cierre espera escrituras y guarda el perfil pendiente. Con datos inválidos
  o un conflicto queda abierto, preservando campos. Un cambio remoto del
  personaje con borrador exige «Recargar datos y descartar borrador» antes
  de guardar; una escritura atrasada nunca pisa silenciosamente el cambio.
  Una carga fallida del catálogo permite seguir con reglas oficiales y
  reintentar. Los listeners se liberan al cerrar.

El prototipo canónico añade «Magia del personaje» con datos y cambios
sintéticos, parámetros/espacios y alta/baja de conocidos. Conserva sus SVG
embebidos y tooltips offline; no se crearon HTML alternativos.
`node scripts/update-ui-prototype-spell-editor.mjs` mantiene su CSS acotado al
editor e idempotente; se regeneró el sprite con el script oficial del proyecto.

Validación: **210 pruebas en 15 archivos**, incluidos seis recorridos nuevos
del editor real con repositorio simulado y seis pruebas de perfil atómico,
además de Nueva, prototipo, bundle, reglas de conjuros y seis interfaces de
clase. Tras los ajustes de presentación volvieron a pasar **85 pruebas en
cuatro archivos**, después **79 en tres**, y tras serializar el refresco final
pasaron los **seis recorridos específicos del editor**. Typecheck,
`git diff --check`, generación idempotente del CSS y
`npm run build:v2 -- --emptyOutDir=false` pasaron. El build activo conserva
el aviso habitual de chunks grandes. No se repitió la suite V2 completa.

Límite visual: el host de navegador no estuvo disponible. Chrome nativo pudo
inspeccionarse, pero la acción de abrir una pestaña no tuvo geometría de entrada
válida y el intento posterior detectó actividad del usuario en la ventana.
Se detuvo la revisión sin navegar ni afirmar capturas del editor. Sigue pendiente
la comprobación visual real en navegador/WebView.

Siguiente tarea concreta: recargar TaleSpire, abrir «Editar conjuros» y comprobar
el editor propio. Modificar característica, bonos y espacios, guardar y volver
a la lista; añadir/quitar una referencia ordinaria y confirmar que su regla no
es editable. Revisar conocidos de clase/origen y objetos no identificados,
catálogo de campaña, borrador con actualización remota y cierre con una
escritura pendiente. Medir 320/440/640 px, ambos temas, teclado/táctil, nombres
largos y listas grandes. Retomar luego la comprobación de gasto tras resultados
y las tareas previas de descanso y persistencia. Actual sigue por defecto,
la elección es local y no se editaron `.localstorage/` ni Toolset.

### Conjuros completados al recibir resultados y controles compactos · 2026-11-23

El usuario cambió el momento de gasto y la secuencia de botones. Esta entrega
sustituye el flujo de «Lanzar → Ataque → Daño» de la iteración anterior:

- Con ataque y daño: la tarjeta comienza sólo con Ataque. Al recibir su resultado
  muestra Daño y una cruz accesible para registrar el fallo sin tirar daño.
  El gasto se registra al recibir el resultado de daño o al pulsar esa cruz.
- Con sólo daño (incluidas salvaciones): comienza con Daño y gasta al recibir
  el resultado. Con sólo ataque, gasta al recibir ese resultado. Sin ataque ni
  daño: conserva Lanzar y registra el gasto directamente.
- `SpellExecutions` distingue el envío a bandeja (`submitted`) del resultado
  (`rolled` o evento nativo con correlación). Mientras espera no habilita la
  parte siguiente ni descuenta espacios, cargas o usos. Ignora resultados
  ajenos, repetidos, retirados o posteriores al cierre del controlador.
- El plan de nivel/modo/opciones se valida con las reglas existentes sin
  persistirlo. Queda fijo hasta terminar el conjuro y el comando compartido
  registra el gasto y la concentración al finalizar. La confirmación sigue
  ligada al personaje/campaña originales aunque cambie la navegación.
  Las fichas de jugador, GM y las abiertas por el GM reciben tanto resultados
  como retiradas de la bandeja.
- Un fallo de tirada permite repetirla sin gasto. Retirar dados de la bandeja
  devuelve el control a esa parte. Un fallo al guardar el gasto conserva un
  acceso «Registrar gasto» para reintentar sin tirar otra vez. Un fallo de la
  consulta del medidor de almacenamiento tras guardar no repite el coste.
  Se conserva un solo conjuro pendiente por personaje; no se impide operar
  otro personaje. Guardar/cerrar mediante la interfaz espera que se termine.
- Los niveles usan `N1`, `N2`, etc.; el detalle completo de disponibilidad/modo
  queda en la ayuda nativa. Si sólo hay una elección válida, se muestra una
  etiqueta en lugar del combo. El control ya no se expande a 150 px ni tiene
  el rótulo visible «Lanzar como»; el nombre accesible se conserva.
- Lanzar usa el azul de magia, Ataque el dorado de sus indicadores y Daño el
  rojo de daño; borde, superficie y texto expresan el concepto en ambos temas.
  La cruz conserva nombre accesible, ayuda y tamaño táctil.
- En Conjuros, Acciones y Equipo, Filtros comparte fila con la búsqueda y su
  panel se despliega inmediatamente debajo. Se conserva la prioridad,
  selección múltiple y persistencia de cada lista.
- El prototipo canónico conserva datos y comandos sintéticos, SVG y tooltips
  offline. Incluye Descarga de fuego para revisar ataque/daño/cruz y un control
  explícito «Recibir resultado de ejemplo» para distinguir envío de resultado.
  No se agregaron iconos ni HTML alternativos.

Validación: **261 pruebas distintas en 21 archivos**. La ejecución amplia pasó
252 en 20 archivos; tras los últimos ajustes volvieron a pasar 102 en seis
archivos, incluidos build e integración. El arranque con avisos nativos de
retirada y ficha administrada por el GM pasó luego nueve pruebas. Se comprobaron
resultado nativo simulado, correlación, gasto demorado, último espacio,
cambio de personaje, eventos repetidos, retirada/reintento, fallos de escritura,
cruz de fallo, niveles, opciones de clase, filtros y prototipo. Typecheck,
`git diff --check` y `npm run build:v2 -- --emptyOutDir=false` pasaron. El build
activo conserva el aviso habitual de chunks grandes. No se repitió toda la
suite V2 ni se hizo una revisión visual de la WebView o una tirada en TaleSpire
real durante esta iteración.

Siguiente tarea concreta: recargar TaleSpire y comprobar Ataque → resultado →
Daño/cruz en un conjuro con espacio, Daño → resultado en uno de salvación y
Lanzar en uno utilitario. Confirmar que poner o retirar dados de la bandeja no
gasta, que el resultado final sí lo hace y que la cruz consume sin daño.
Revisar selección compacta y colores a 320/440/640 px, ambos temas, teclado y
táctil; comprobar la fila búsqueda/Filtros en las tres listas y la recepción
remota con un conjuro pendiente. Los pendientes viven en la sesión: no se afirma
recuperación después de una recarga forzada o cierre del proceso. Retomar luego
las verificaciones anteriores de descanso/recursos y filtros entre sesiones.
Actual sigue por defecto, la elección sigue local y no se editaron datos de
`.localstorage/` ni Toolset.

### Preparación general y lanzamiento directo de conjuros · 2026-11-23

El usuario pidió un único acceso «Preparar conjuros» arriba de la lista y que
«Lanzar» ejecute el lanzamiento, sin abrir un panel para volver a pulsarlo.
Esta entrega sustituye los accesos de preparación y lanzamiento descritos en
las iteraciones del 2026-11-19 y 2026-11-22:

- Nueva muestra «Preparar conjuros» en la cabecera. El panel reúne las listas
  de clase con sus límites y requisitos compartidos, más los conjuros ordinarios
  que pueden prepararse individualmente. No incluye navegación de ficha,
  catálogo ni controles de lanzamiento. Las tarjetas de juego ya no ofrecen
  Preparar/Despreparar/Cambiar preparación.
- «Lanzar» ejecuta una vez el mismo handler de `BrowserApp`: persiste espacios,
  cargas, usos y concentración según las reglas existentes. No abre el diálogo
  ni expande la descripción. Los niveles, rituales, modos gratuitos y opciones
  de clase se eligen directamente en la tarjeta. Las dos presentaciones usan
  `spell-cast-controls.ts` para generar las mismas opciones de lanzamiento.
- Tras lanzar aparece Ataque si corresponde; después de resolverlo aparece
  Daño si corresponde. Un conjuro sin ataque habilita directamente Daño cuando
  tiene expresión, y uno sin ninguna tirada sólo registra el lanzamiento.
  Las tiradas invocan el servicio real de dados compartido, conservando ventaja,
  inspiración y condiciones. Cada resolución exitosa retira su botón; un fallo
  del servicio permite reintentar sin gastar otro espacio.
- Las resoluciones siguen disponibles después de gastar el último espacio.
  El doble clic durante una operación no duplica el lanzamiento. Los campos
  elegidos sobreviven a cambios de sección y actualizaciones; las opciones
  agotadas se vuelven a validar antes de ejecutar. La elección y las resoluciones
  se separan por personaje y se descartan al cambiar de campaña. Un lanzamiento
  nuevo reemplaza el daño pendiente con la expresión del nuevo nivel elegido.
- El único prototipo canónico refleja la preparación general y el lanzamiento
  directo, manteniendo datos, gasto y resoluciones sintéticos y offline. No se
  agregaron iconos ni HTML alternativos; conserva SVG y tooltips locales.

Validación: **234 pruebas en 18 archivos** entre integración de Nueva,
interfaces, prototipo, build, conjuros, objetos, dados y seis interfaces de clase.
La primera ejecución pasó 141 pruebas en siete archivos y otra pasó 92 en once;
se añadió después el recorrido de opciones del mago y volvieron a pasar las
**41 pruebas de `next-live.test.ts`**. Se verificaron gasto real en el repositorio
simulado, concentración, ataque/daño con el adaptador de dados, nivel superior,
último espacio, rituales/trucos/a voluntad, cargas de objeto, fallo de comando,
fallos de ataque/daño, doble clic y preparación ordinaria/de clase. Typecheck,
`git diff --check` y `npm run build:v2 -- --emptyOutDir=false` pasaron. El build
activo está actualizado, con el aviso habitual de chunks grandes. No se repitió
la suite V2 completa; no se afirma una comprobación visual o de dados nativos
en TaleSpire durante esta iteración.

Siguiente tarea concreta: recargar el Symbiote en TaleSpire y abrir Conjuros en
Nueva. Comprobar el acceso general de preparación, elegir un nivel/ritual y
lanzar con un clic. Confirmar espacio/carga y concentración, luego Ataque y Daño
en la bandeja nativa; repetir con salvación, sin daño y último espacio. Revisar
las opciones de clase, teclado, recepción remota y ambos temas a 320/440/640 px.
Continuar después las verificaciones de descanso/recursos y persistencia entre
sesiones pendientes. Actual sigue por defecto, la elección de interfaz sigue
local y no se modificaron `.localstorage/` ni Toolset.

### Descanso y recursos con la jerarquía compacta de la ficha · 2026-11-22

El usuario pidió mejorar Descanso y Recursos manteniendo las guías vigentes.
Nueva usa ahora una presentación común (`next-recovery.ts` y
`next-recovery.css`) en la ficha y en los paneles aislados:

- Descanso comienza con PG y dados disponibles; corto y largo tienen controles
  reconocibles con ícono, nombre y una explicación breve del alcance. El gasto
  de dados de golpe queda en su propio bloque, con cantidad, curación registrada
  y una acción única. Las reglas se consultan en un detalle secundario.
- Sin dados disponibles, se explica el estado y los campos quedan ocultos y
  deshabilitados. Un descanso largo vuelve a habilitar los controles cuando
  corresponde. Se conservan los IDs y `data-resource-action` de los handlers
  compartidos; no se añaden tiradas ni reglas de recuperación alternativas.
- Los recursos de la ficha agrupan nombre, contador, recuperación y acción.
  Una barra pequeña acompaña el número accesible y el estado «Agotado». Los
  valores conservan explicaciones y el uso continúa desde el mismo comando.
- Las operaciones de clase muestran el recurso elegido con su contador y su
  cadencia, evitando títulos y marcos duplicados. Conservan el DOM oculto que
  necesitan los binders. Recuperación arcana organiza los campos N1–N5 en una
  cuadrícula compacta; avisa y deshabilita la operación si no hay espacios
  gastados recuperables. Las opciones de Canalizar Divinidad y demás clases
  mantienen sus controles y validaciones compartidos.
- Los estilos usan los tokens existentes, nombres completos, números tabulares,
  distribución flexible y controles de al menos 44 px con puntero táctil. Los
  descansos pasan a una columna bajo 380 px. La acción principal conserva texto
  de alto contraste y usa el acento en superficie/borde.

El único prototipo canónico comparte esos estilos mediante
`node scripts/update-ui-prototype-recovery.mjs`. Su descanso pasa a operar sólo
sobre el personaje seleccionado, con corto/largo y gasto de dados, retirando
el selector experimental de participantes. Descanso y Recuperación arcana
mantienen abierto el contexto para consultar el resultado. La maqueta conserva
datos y comandos sintéticos, SVG oficiales embebidos y tooltips locales; no se
crean otros HTML ni se conecta su lógica al juego.

Validación: **174 pruebas en 13 archivos**, incluidas Nueva, descanso/recursos
compartidos, clases, prototipo y bundle. Después del ajuste final de Recuperación
arcana pasaron **59 pruebas en tres archivos**. Se comprobaron gasto/curación,
estado sin dados y recuperación posterior, recursos agotados, uso real de
Recuperación arcana/Canalizar Divinidad, foco en campos del ejemplo y bloqueo
de un segundo uso. Typecheck, `git diff --check` y el build con
`npm run build:v2 -- --emptyOutDir=false` pasaron; queda el aviso habitual de
chunks grandes. La regeneración del CSS del prototipo es idempotente. No se
repitió toda la suite V2 para este ajuste de presentación.

Límite visual: el host de navegador no estuvo disponible. El intento posterior
de revisar Chrome mediante control nativo fue detenido por el control automático
porque no pudo determinar la URL actual con suficiente confianza. No se hicieron
más acciones de UI tras ese bloqueo, ni se afirma una revisión por capturas.
Las pruebas DOM no verifican medidas o desbordamientos reales de la WebView.

Siguiente tarea concreta: revisar Descanso y Recursos en Nueva y en el prototipo
a 320/440/640 px, ambos temas, teclado y táctil. Comprobar nombres largos,
contador/recuperación/acción, estado vacío/agotado y recepción remota con campos
pendientes. Confirmar en TaleSpire el gasto de dados y un descanso corto/largo,
una recuperación arcana y una opción de Canalizar Divinidad. Verificar también
la persistencia entre sesiones de la entrega anterior. Actual sigue por defecto,
la elección sigue local y no se editaron archivos de campaña ni Toolset.

### Persistencia nativa de filtros y botones de conjuro según estado · 2026-11-22

El usuario confirmó que la pérdida de filtros ocurría dentro de TaleSpire.
La implementación anterior dependía exclusivamente de `window.localStorage`;
la prueba de reapertura recreaba la vista conservando ese almacenamiento. No
cubría la pérdida del almacenamiento de la WebView entre sesiones del juego.

Ahora el arranque de TaleSpire carga las preferencias de listas desde
`TS.localStorage.global` antes de crear Nueva y pasa el mismo adaptador a jugador,
GM y fichas administradas. Se guardan prioridad de criterios, dirección,
selecciones múltiples/vacías, búsqueda y apertura, con las mismas claves por
cliente/campaña/rol/lista. Las preferencias de navegador existentes sirven de
respaldo y migran al almacenamiento nativo al utilizarse. El navegador externo
continúa usando su almacenamiento propio, ligado a su origen.

El adaptador sólo persiste claves de listas en su espacio de nombres; conserva
otros datos del blob global y rechaza formatos desconocidos sin sobrescribirlos.
Agrupa y serializa escrituras, conserva el último cambio mientras hay una
escritura pendiente y permite reintentar fallos; los avisos de almacenamiento
quedan identificados en consola. No usa el blob de campaña ni guarda credenciales.
Guardar/cerrar la vista espera las escrituras pendientes. Las pruebas usan blobs
simulados, sin editar archivos de datos del usuario.

En conjuros, Nueva deja de mostrar textos/acciones fijos: un conjuro ordinario
preparado ofrece **Despreparar**, uno sin preparar ofrece **Preparar** y una lista
de clase ya preparada ofrece **Cambiar preparación**, con sus controles compartidos.
**Lanzar** aparece sólo cuando el cálculo compartido lo considera disponible;
se mantienen rituales y lanzamientos gratuitos/a voluntad válidos. Una ficha
sin definición o a 0 PG no cuenta como lista para lanzar. El mismo cálculo sigue
alimentando los filtros y controles de Actual. No cambian los comandos ni costes.
El prototipo canónico aplica la misma condición entre su filtro sintético de
disponibilidad y su botón Lanzar; conserva datos y acciones de ejemplo separados.

Validación inicial: **102 pruebas en ocho archivos**, incluidos una sesión nueva
con `localStorage` borrado, las tres listas, prioridad/dirección/selecciones,
preservación de datos globales, escrituras concurrentes/fallidas y estados de
preparación/lanzamiento. Después se añadió una prueba del arranque con lectura
nativa pendiente y se reforzó el cierre de la cola de escrituras. Typecheck y
`npm run build:v2 -- --emptyOutDir=false` pasaron; queda el aviso habitual de
chunks grandes. La suite V2 completa ejecutó **1574 pruebas en 176 archivos**:
pasaron 1573 y una expectativa antigua de Actual contaba como listos tres conjuros
sin definición. Se actualizó esa expectativa para contar sólo el ritual con
definición y volvieron a pasar las **31 pruebas de `player-interface.test.ts`**.
No hubo cambios adicionales de código de producción tras la ejecución global;
no se repitió toda la suite después de corregir la expectativa. `git diff --check`
pasó.

Siguiente tarea concreta: cerrar y reabrir TaleSpire después de cambiar filtros
en Acciones/Conjuros/Equipo; verificar prioridad, dirección, casillas y búsqueda.
Comprobar Preparar/Despreparar/Cambiar preparación y la aparición de Lanzar tras
preparar, gastar/recuperar recursos o perder acceso a un objeto. Confirmar rituales
y usos gratuitos legítimos, ambos temas y 320/440/640 px. La comprobación real de
la WebView y dos clientes continúa pendiente. Actual sigue por defecto y la
elección de interfaz permanece local.

### Color del texto por tipo de daño · 2026-11-21

Los nombres de tipos de daño de ataques y conjuros usan ahora su color semántico:
fuego naranja, frío celeste, rayo azul, ácido verde amarillento, veneno verde,
radiante dorado, psíquico rosa, fuerza/necrótico violetas y tonos propios para
los daños físicos y trueno. Curación mantiene un verde específico. El nombre
del tipo permanece visible; los tipos desconocidos conservan texto neutro.

Nueva, Actual, los paneles compartidos y los conjuros de monstruos reutilizan
`damage-types.ts` y la hoja común `design-system/damage-types.css`. Las etiquetas
con varios tipos se separan para dar a cada nombre su color. Se reconocen los
nombres españoles/ingleses del catálogo. La paleta tiene variantes claras y
oscuras, con contraste comprobado de al menos 4.5:1 en las superficies de tarjeta.
Los comandos, fórmulas y reglas no cambian.

El único prototipo canónico conserva sus acciones sintéticas y sus íconos
locales. Su paleta y reglas de color quedan embebidas, sin solicitudes de red;
se actualizan con `node scripts/update-ui-prototype-damage-colors.mjs`. No se
agregaron íconos ni HTML alternativos.

Validación: **94 pruebas en seis archivos** (Nueva, Actual, monstruos, prototipo,
sistema de diseño y bundle). Después del ajuste final de estilo del prototipo
y la comprobación de daño mixto pasaron otra vez **55 pruebas en tres archivos**.
Typecheck, `git diff --check` y
`npm run build:v2 -- --emptyOutDir=false` pasaron; el build activo está actualizado
y conserva el aviso habitual de chunks grandes. No se repitió toda la suite V2
para este cambio de presentación.

Siguiente tarea concreta: recargar TaleSpire y comprobar colores en ataques,
conjuros de daño único/mixto y paneles, a 320/440/640 px y en ambos temas; revisar
también los indicadores de salvación y las tiradas tras los arreglos anteriores.
La validación visual en la WebView sigue pendiente. Actual continúa por defecto
y la elección sigue local; no se modifican `.localstorage/` ni Toolset.

### Indicadores de salvación con característica y dificultad · 2026-11-21

A pedido del usuario, los indicadores de resolución por salvación muestran
siempre el ícono aprobado `shield-check`, la característica abreviada y luego
la dificultad: por ejemplo, `SAB 15`, `INT 14` o `CAR 16`. Se usa la característica
de la salvación del objetivo, no la característica de lanzamiento del conjurador.
La ayuda y el nombre accesible conservan el nombre completo y la indicación CD.

El formato compartido está aplicado a las tarjetas de conjuros de Nueva,
las lecturas de juego/edición de Actual y sus paneles en Nueva, los conjuros
almacenados cuando requieren salvación y las tarjetas de conjuros de monstruos.
Se reconocen nombres y abreviaturas en español e inglés. Si falta la CD del
monstruo se mantiene `pendiente` y su aviso de configuración. No cambian reglas,
tiradas, comandos ni datos de campaña.

El prototipo canónico conserva su ejemplo sintético de Bola de fuego y ahora
muestra el ícono y `DES 15`; mantiene SVG local y ayuda offline. Se reutiliza
el ícono existente, sin agregar nombres al sprite ni crear otros HTML.

Validación: **96 pruebas en siete archivos**, incluidos los seis tipos de
salvación en Nueva y Actual (juego/edición), característica del objetivo distinta
de la del conjurador, CD pendiente de monstruos, prototipo offline, conjuros de
objetos/almacenados y regresión del bundle. Typecheck y el build con
`npm run build:v2 -- --emptyOutDir=false` pasaron; se conserva el aviso de chunks
grandes. `git diff --check` pasó. No se repitió la suite V2 completa después de
este cambio de presentación; la ejecución completa anterior corresponde al
arreglo de arranque de abajo.

Siguiente tarea concreta: recargar en TaleSpire y revisar que el indicador
ícono/característica/valor se lea completo en 320/440/640 px, ambos temas y las
tarjetas/paneles de ambas interfaces. Confirmar también la bandeja de dados tras
el arreglo de arranque y retomar el recorrido operativo del 2026-11-19. La
validación visual en la WebView sigue pendiente. No se toca `.localstorage/`
ni Toolset; Actual continúa por defecto y la elección de interfaz sigue local.

### Corrección del arranque y dados nativos · 2026-11-21

Ante el reporte de botones sin dados y `timeout waiting on user callback. init
failed`, se corrigió una carrera en el arranque compartido. Antes se detectaba
`window.TS` una sola vez durante la evaluación del módulo: si la inyección
llegaba después, se iniciaba el modo navegador y no se registraba el callback
de estado. Además, todos los callbacks dependían de terminar de cargar el módulo.
La documentación oficial permite que los scripts HTML precedan a la inyección:
<https://symbiote-docs.talespire.com/index.html#injection>.

`v2.html` registra ahora todos los callbacks del manifiesto con un script
síncrono anterior al bundle y conserva los eventos hasta conectar la aplicación.
El arranque relee el API al recibir `hasInitialized`; el modo navegador sólo
se decide después de `load` si no existe `TS`. Se conservan Actual por defecto,
la preferencia local y los comandos de juego existentes en ambas interfaces.

Validación: **1554 pruebas en 175 archivos** en la suite V2 completa, con dos
workers y timeout de 20 segundos. Antes pasaron **32 pruebas en cinco archivos**, incluyendo inyección
tardía con envío a la bandeja y recepción del resultado en Actual/Nueva,
inicialización anterior al módulo, arranque único, iniciativa y el HTML del
build de producción con todos los callbacks del manifiesto. Typecheck y
`npm run build:v2 -- --emptyOutDir=false` pasaron, con el aviso habitual de
chunks grandes. `git diff --check` pasó. El build activo está regenerado. No se modificaron datos de
`.localstorage/` ni Toolset.

Límite: no se pudo conectar al depurador local de TaleSpire; la corrección está
validada con el API simulado y el bundle real, pendiente de confirmar en el juego.
Siguiente tarea concreta: recargar el Symbiote en TaleSpire, comprobar que no
aparece el timeout y pulsar una característica/salvación/habilidad en ambas
interfaces; confirmar que aparece el dado en la bandeja y se recibe su resultado.
Después continuar el recorrido operativo y visual pendiente del 2026-11-19.

### Acciones integradas y filtros por cliente/campaña · 2026-11-19

El usuario pidió conservar los filtros por jugador/sesión, reducir Descanso a
sus opciones y ejecutar las acciones desde Nueva sin navegar por la ficha previa.
Esta entrega sustituye los accesos generales de juego de las iteraciones anteriores:

- Conjuros, Equipo y Acciones guardan búsqueda, selecciones múltiples, prioridad,
  dirección y apertura en preferencias locales del cliente, separadas por campaña
  y rol. Cambiar de personaje no las reinicia; recargar Nueva las restaura. No se
  guardan en la campaña ni se sincronizan con otros jugadores. Se normalizan datos
  inválidos, criterios obsoletos y criterios nuevos; el almacenamiento inaccesible
  no impide jugar. Los menús transitorios y mensajes no se persisten.
- Descanso sólo muestra corto/largo y gasto de dados con su curación registrada.
  PG, agotamiento, preparación y recursos de clase tienen sus propios accesos.
  No hay selector de sección, modo, personajes, historial ni paneles de clase
  dentro de Descanso.
- Las tarjetas de acciones tienen Lanzar, Ataque y Daño según sus capacidades.
  Lanzar habilita las resoluciones; cada tirada exitosa consume sólo su botón.
  Se invocan los mismos handlers de `BrowserApp`, sin abrir una vista de juego.
  Se conservan modos d20, inspiración, condiciones, fallos y daño de armas nativas,
  incluidos crítico, 20 natural y la elección de Hoja Fásica.
- Los recursos ordinarios gastan su uso desde Ficha. Los recursos con operación
  de clase se identifican por sus IDs de runtime; abren sus controles junto al
  recurso, en lugar de navegar a Rasgos. Recuperación arcana muestra los espacios
  a recuperar y Canalizar Divinidad sus poderes disponibles. Las reservas con
  varias operaciones comparten sus controles autoritativos de clase. Una operación
  de clase con un único botón y sin campos se ejecuta desde Usar, sin abrir un
  panel adicional. Se espera el comando completo, incluida la generación de su
  ID, antes de actualizar la ficha o permitir cerrar.
- Lanzamiento de conjuros y gestión de un objeto abren sólo la entidad elegida,
  dentro de su tarjeta, sin navegación general ni ajustes de personajes. La
  preparación ordinaria se cambia directamente; las clases que preparan una
  lista abren esa lista con sus límites y requisitos compartidos. Los accesos de
  cabecera a acciones/conjuros quedan identificados como editores.
- Los paneles integrados esperan operaciones antes de cerrar y conservan su DOM,
  campos y foco cuando Nueva recibe actualizaciones. Editores generales y gestión
  GM siguen usando sus controladores compartidos y sus presentaciones aisladas.
  Actual sigue siendo el valor por defecto; no se carga su CSS para el personaje.

El prototipo canónico sigue siendo sintético y offline. Conserva los filtros al
cambiar personaje y los restaura desde su almacenamiento propio de demostración;
comparte únicamente el helper de preferencias de presentación. Sus acciones de
ejemplo siguen separadas de los comandos de campaña. No se añaden HTML ni iconos.
No se modifica `.localstorage/` ni Toolset.

Validación: la suite V2 completa pasó con **1549 pruebas en 175 archivos**, dos
workers y timeout de 20 segundos. Después se completó la ejecución directa de
recursos de clase sin elecciones y su espera de comandos; pasaron **112 pruebas
en diez archivos**, incluidos los recorridos de Nueva, filtros, gestos, prototipo,
Clérigo, daño nativo de armas y la regresión del build minificado. No se repitió
la suite completa después de ese ajuste. Una última ejecución pasó **133 pruebas
en once archivos**: Nueva (31 recorridos operativos), las diez interfaces de clase
y el daño directo de arma con 20 natural integrado en Nueva. Typecheck y el build final con
`npm run build:v2 -- --emptyOutDir=false` pasaron; se conserva el aviso habitual
de chunks grandes. `git diff --check` pasó.

Límite: las pruebas DOM no validan el layout de la WebView. No hay validación
nueva en TaleSpire ni con dos clientes reales. Las operaciones sobre objetivos
externos conservan los límites y confirmaciones del controlador compartido.

Siguiente tarea concreta: recargar Nueva en TaleSpire y comprobar los filtros
tras cambiar personaje y recargar, Descanso sin controles ajenos, un ciclo
Lanzar/Ataque/Daño y las opciones de Canalizar Divinidad/Recuperación arcana.
Recorrer conjuros, preparación y objetos dentro de sus tarjetas, cerrar con
Escape y repetir con recepción remota mientras hay campos pendientes. Revisar
320/440/640 px, ambos temas y teclado/táctil; contrastar los resultados con otro
cliente en Actual. Ajustar sólo la presentación con esa evidencia y mantener
los comandos compartidos y el único prototipo canónico.

### Opciones múltiples con casillas y Todos · 2026-11-17

El usuario pidió poder marcar varias opciones dentro de cada criterio y que
Todos marque el conjunto. Se aplica en Conjuros, Equipo y Acciones de Nueva
y en el único prototipo canónico, conservando las fichas compactas y su arrastre:

- Cada opción tiene una casilla nativa, en lugar del selector de una sola opción.
  Los valores marcados dentro de un criterio se combinan con OR; los distintos
  criterios se combinan con AND. Una tarjeta con varios valores coincidentes
  aparece una sola vez. Ninguna opción marcada da una lista vacía.
- Todos marca todas las casillas a la vez; desmarcarlo vacía la selección. Se
  ve marcado si están todas, sin marcar si no hay ninguna e indeterminado si
  hay algunas. Marcar cada opción individualmente hasta completar el conjunto
  equivale a pulsar Todos. En ese estado también se incluyen las opciones nuevas
  recibidas; una selección parcial conserva sus marcas y no añade valores nuevos.
- Las fichas muestran una opción, «N opciones» o «Ninguno» cuando corresponde.
  Los contadores siguen contando únicamente datos públicos. Al reordenar se
  conserva el conjunto marcado, su dirección y el desempate Nombre A–Z.
- El menú permanece abierto al marcar, con foco en la casilla y conservando
  su desplazamiento. Esto también se conserva en recepciones remotas. Se mantiene
  Escape, clic fuera, arrastre/teclado y la alternativa Antes/Después. Las filas
  completas de casillas tienen objetivo táctil de 44 px, sin agrandar la franja.
- La selección es estado local de presentación (`values: null` para Todos,
  array vacío para ninguno y array de claves para una selección parcial).
  No hay cambios de campaña, migraciones ni reglas de juego. El HTML conserva
  datos sintéticos y el helper se regenera con el script existente. No se
  añaden iconos ni dependencias, ni se toca `.localstorage/` o Toolset.

Archivos: `next-list-filters.ts`, `next-app.ts`, comprobaciones de filtros vacíos
en las tres listas, `next.css`, pruebas y HTML canónico regenerado.

Validación: typecheck y **104 pruebas en once archivos** pasaron: listas,
gestos, prototipo, paneles operativos, disponibilidad y build minificado.
Se cubren OR/AND, selección vacía, Todos, estado indeterminado, equivalencia
al marcar individualmente el conjunto, recepción de opciones nuevas, foco,
scroll y ausencia de escrituras. El build con
`npm run build:v2 -- --emptyOutDir=false` pasó; conserva el aviso de chunks
grandes. `git diff --check` pasó. No se repite la suite de reglas completa;
no se cambia el cálculo de disponibilidad ni los comandos.

Límite visual: las pruebas DOM no miden el WebView real. No se reintenta la
automatización de navegador bloqueada anteriormente ni se afirma revisión
visual nueva de TaleSpire.

Siguiente tarea concreta: recargar Nueva y probar dos o más niveles/escuelas,
categorías de equipo y activaciones de acciones. Comprobar Todos marcado,
indeterminado y vacío; combinar dos criterios y revisar nombres A–Z. Abrir un
menú largo, desplazarlo y marcar varias opciones de abajo sin perder posición;
repetir con actualizaciones remotas. Arrastrar una ficha con varias marcas y
revisar ambas direcciones, teclado y táctil a 320/440/640 px y ambos temas.
Continuar luego con la revisión operativa y de dos clientes anterior.

### Criterios compactos arrastrables con opciones al pulsar · 2026-11-17

El usuario aclaró que imaginaba un criterio al lado de otro y sus opciones
ocultas hasta pulsarlo. Esta iteración sustituye las filas de la entrega anterior
en Conjuros, Equipo y Acciones de Nueva y en el único HTML canónico:

- Fichas compactas en una franja que envuelve según el ancho. Cada una muestra
  número de prioridad, nombre, dirección y valor filtrado cuando lo hay. El
  criterio Nombre A–Z aparece fijo al final; no se puede arrastrar ni invertir.
- Pulsar una ficha abre un único menú con el selector de filtro y su dirección.
  Los controles «Antes/Después» quedan dentro de ese menú como alternativa.
  Los selectores y botones de orden no ocupan lugar en la franja cerrada.
  El menú flota junto a la ficha, acotado al ancho del panel; puede abrir hacia
  arriba si falta lugar abajo. No se añade su altura al flujo de las tarjetas.
- Arrastre con mouse mediante Drag and Drop y con táctil/lápiz mediante Pointer
  Events, incluidos saltos entre filas. Se indica el destino antes/después y se
  cambia la prioridad solo al soltar. Los valores y direcciones viajan con el
  criterio. Se rechazan arrastres externos y entre secciones; Escape, cancelación
  o reemplazo de la vista durante la recepción no aplican una operación parcial.
- Con teclado, Alt + flechas mueve la ficha y conserva el foco. Al abrir el
  menú se enfoca su selector. Escape cierra primero el menú y vuelve a la ficha;
  otro Escape pliega Filtros. Clic fuera cierra las opciones sin consumir la
  acción de navegación/juego que se pulsó. Un arrastre táctil no abre además
  el menú mediante su clic sintético. Controles táctiles de al menos 44 px.
- Se mantienen los mismos filtros, orden real, desempate alfabético, búsquedas,
  contadores, privacidad, comandos y configuración local de la entrega anterior.
  La maqueta sigue con datos sintéticos y sin operaciones de campaña. El helper
  de presentación y el controlador de gestos se incrustan con el generador
  existente; el sprite oficial se regeneró (105 SVG locales).

Archivos principales: `next-list-filters.ts`, `next-filter-drag.ts`,
`next-app.ts`, `next.css`, HTML canónico y generador de filtros. No se modifica
`.localstorage/`, Toolset, las reglas de juego ni el valor por defecto de Actual.

Validación: typecheck y **98 pruebas en once archivos** pasaron, incluidas cinco
de gestos, los recorridos de arrastre de Nueva/prototipo, apertura y cierre de
un único menú, paneles operativos y regresión del build minificado. El build con
`npm run build:v2 -- --emptyOutDir=false` pasó y conserva el aviso de chunks
grandes. No se repite la suite de reglas completa en este cambio de interacción.

Límite: las pruebas DOM validan eventos, orden, foco y estados; no miden el
layout real. No se reintenta la automatización de Chrome bloqueada en la entrega
anterior ni se afirma validación visual nueva en TaleSpire.

Siguiente tarea concreta: recargar Nueva y revisar las fichas de filtros a
320/440/640 px y en ambos temas. Arrastrar entre posiciones y entre filas,
comprobar los indicadores de destino y el nombre fijo al final. Abrir una ficha
de la primera/última fila y cerca del borde inferior para comprobar el menú,
su ajuste al ancho y el foco. Repetir con táctil/lápiz y Alt + flechas; cancelar
el gesto, pulsar fuera y usar Escape. Combinar después los valores y direcciones
ya registrados en la entrega anterior, incluida una recepción remota durante
el arrastre. Continuar luego con la validación operativa y de dos clientes.

### Filtros combinables y prioridades de orden en las tres listas · 2026-11-17

Se aplica el pedido del usuario en Nueva y en el único HTML canónico:

- Conjuros, Equipo y Acciones tienen un botón **Filtros**, cerrado inicialmente,
  con contador de criterios que excluyen resultados. La búsqueda queda accesible
  fuera del desplegable. Escape cierra el panel y devuelve el foco al botón.
- Cada fila tiene selector de valor, dirección ascendente/descendente y botones
  para subir/bajar prioridad, utilizables con teclado y táctil. Las listas se
  ordenan por esas filas de arriba hacia abajo; «Todos» ordena sin excluir.
  El nombre A–Z es siempre el último desempate y no puede invertirse ni moverse.
  Los datos sin registrar quedan al final en ambas direcciones.
- Conjuros incluye nivel, tiempo, genera daño, concentración, duración,
  ataque/salvación, escuela, tipo de daño/curación, estado de lanzamiento,
  requiere preparación, preparación, ritual, alcance, componentes, salvación,
  origen, característica de lanzamiento y efecto activo. La curación sola no
  cuenta como daño. Se usan metadatos registrados, sin deducirlos del texto.
- «Listo para usar» usa `spellLaunchState`, extraído sin cambiar su cálculo
  desde BrowserApp a un helper compartido con Actual: espacios, preparación,
  rituales, objetos, usos innatos y modos gratuitos conservan sus reglas.
- Equipo filtra tipo/categoría, equipado, mágico, sintonía/requisito, consumible,
  utilizable, cargas, efecto, identificación, grupo, cantidad, pesos, valor,
  daño, tipos de arma/defensa y propiedades. Los datos privados y el grupo de
  objetos sin identificar no participan en opciones, contadores ni orden.
- Acciones filtra categorías, activación, daño/tipo, alcance, característica,
  competencia, tipo de arma, propiedades, modo y origen. Las categorías de las
  acciones y propiedades de objetos coinciden sin duplicar tarjetas cuando
  tienen varios valores. Las tres listas mantienen filtros,
  prioridades, direcciones y apertura al navegar o recibir actualizaciones.
  La configuración es local a esta ejecución y se reinicia al cambiar personaje
  o campaña; «Limpiar filtros» conserva prioridades y direcciones elegidas.
- Daño usa **espadas cruzadas**; curación conserva su corazón. El prototipo
  sigue siendo sintético y autónomo, con SVG oficiales y ayudas locales.
  `scripts/update-ui-prototype-filters.mjs` incrusta únicamente el helper de
  presentación y su CSS; las facetas de ejemplo y las reglas de juego siguen
  separadas. El generador de iconos incluye referencias de Nueva para no perder
  iconos usados solo por la aplicación (102 SVG incrustados).

Implementación: `next-list-filters.ts`, `next-actions.ts`, `next-spells.ts`,
`next-equipment.ts`, `next-app.ts`, `next.css`, `spell-launch-state.ts`, el HTML
canónico y sus generadores. Actual sigue por defecto, con elección local.
No se modifica `.localstorage/` ni Toolset.

Validación final: typecheck y **92 pruebas en diez archivos** pasaron, incluidas
las **21 pruebas** del prototipo y las cinco de conjuros de objetos.
Cubren precedencia real, dirección por fila, desempate alfabético, unidades de
tiempo, combinaciones, curación, disponibilidad tras agotar espacios, privacidad,
independencia entre listas, foco y Escape, sin escrituras de campaña. El build
con `npm run build:v2 -- --emptyOutDir=false` pasó; conserva el aviso de chunks
grandes. La suite V2 completa ejecutó **1527 pruebas en 173 archivos**:
1526 pasaron y la prueba de las 54 combinaciones de Cazador agotó su límite
explícito de 15 segundos (`ranger-builder.test.ts`, ajeno a estos cambios).
La repetición aislada de esa prueba, con un worker y sin cambiar su límite,
pasó en 13,28 segundos. No se modifican el generador ni sus pruebas para elevar
ese límite. `git diff --check` pasó. No se repite toda la suite después de
la ejecución aislada.

Límite visual: Computer Use capturó Chrome, pero la revisión automática bloqueó
abrir una pestaña porque no pudo determinar su URL actual con suficiente
confianza. Se detuvo la automatización del navegador; no se intentó eludir el
bloqueo. No hay validación visual nueva de los filtros ni prueba en TaleSpire.

Siguiente tarea concreta: recargar Nueva en TaleSpire y abrir Filtros en las tres
listas a 320/440/640 px, claro/oscuro y teclado/táctil. En Conjuros, poner tiempo
primero y daño segundo, invertir ambos y comprobar nombres A–Z dentro de cada
empate; combinar concentración, preparación y listo/no listo. Agotar/restaurar
un recurso por comandos normales y comprobar que se actualiza la lista sin
perder filtros/foco. En Equipo, comprobar que un objeto sin identificar no
revela opciones privadas al filtrar/ordenar. Revisar longitud de selectores,
envoltura de botones y foco al mover una fila hasta un extremo. Después continuar
la validación de paneles operativos y dos clientes registrada el 2026-11-16.

### Ficha operativa sin abrir la presentación de Actual · 2026-11-16

El usuario pidió completar las funciones de la ficha dentro de Nueva. Se elimina
el montaje de la ficha clásica completa al abrir un panel de personaje:

- `next-character-panel.ts` y su CSS presentan una barra compacta propia de Nueva,
  selector de sección, Jugar/Editar, mensajes de resultado, modos d20, historial,
  creación/gestión de personajes y tema. Sin cabecera, pestañas ni CSS de Actual.
- `CharacterPanelPresentation` permite reutilizar los formularios, bindings y
  comandos de `BrowserApp` con esta presentación. No se duplican reglas de clase,
  tiradas, catálogos, validaciones, persistencia ni transferencias. Los controles
  específicos de acciones, conjuros, inventario, rasgos, progresión, notas, extras,
  comercio y biblioteca funcionan dentro del panel. Los formularios compartidos
  reciben los estilos compactos de Nueva; no se reescribe cada editor de dominio.
- PG, descansos y recursos tienen controles propios: daño con defensas de objetos,
  curación, temporales, muerte, descansos corto/largo, gasto de dados de golpe con
  curación registrada y agotamiento. Se incluyen los paneles de clase, también
  Recuperación arcana, con los mismos comandos autoritativos.
- Más → Iniciativa permite solicitar la lista, tirar, enviar el resultado y
  compartir estadísticas mediante el runtime de la sesión. Si no hay transporte
  disponible, se informa en el panel. Los modos temporales se consumen y regresan
  a la ficha con su estado actualizado.
- Cambiar sección o modo espera el guardado del resumen, conserva borradores
  inválidos y restaura el foco. La navegación se serializa sin perder elecciones
  rápidas y no altera las preferencias de pestaña/modo de Actual. Crear otro
  personaje o cambiar tema también guarda primero el resumen pendiente.
- Se conservan espera de escrituras al cerrar, conflictos remotos y descarte
  explícito, protección de objetos sin identificar y restricciones de 0 PG.
  Los personajes del GM usan el mismo panel. Combate/contenido/herramientas de
  campaña conservan el panel `GmApp` previo: son una presentación separada de
  la ficha y sus módulos/estilos se cargan solo al abrir ese control GM.

Actual sigue por defecto y la elección es local. La maqueta canónica conserva
sus recorridos sintéticos, sin modificaciones en esta iteración ni HTML nuevos.
No se modifica `.localstorage/` ni Toolset.

Validación: **22 pruebas de comportamiento** en `next-live.test.ts`, usando las
factorías de producción y repositorios en memoria. A las 12 anteriores se suman
dados de golpe/agotamiento, reglas de descansos, edición y daño de acciones,
preparación, notas/extras, monedas entre fichas, navegación con borrador inválido,
iniciativa, Recuperación arcana/progresión y creación. `interface-build.test.ts`
comprueba el artefacto minificado y que las dependencias estáticas del panel de
personaje incluyan su CSS propio y excluyan `styles.css?inline` de Actual.
Pasaron **76 pruebas en siete archivos** (`next-live`, `next-interface`,
`next-play`, `interface-views`, `interface-startup`, `interface-build`,
`ui-prototype`), typecheck, build con
`npm run build:v2 -- --emptyOutDir=false` y `git diff --check`.
Se conserva el aviso de chunks grandes. La suite V2 completa ejecutó **1521
pruebas en 172 archivos**: 1520 pasaron y una detectó pérdida de foco al terminar
la carga asíncrona de Progresión. Se corrigió preservando el control enfocado
dentro del ShadowRoot al renderizar. Después de esa corrección pasaron las 76
pruebas específicas, incluidas las 22 del panel y la comprobación de foco de
Progresión; también se repitieron typecheck y build. No se repitió la suite
completa tras este último ajuste de foco.

Límite visual: el host de navegador informó que estaba indisponible. La captura
de Chrome nativo mediante Computer Use se detuvo porque no pudo determinar la
URL con suficiente confianza para aplicar su política. No se intenta eludir ese
bloqueo. No hay revisión visual nueva ni validación dentro de TaleSpire o con dos
clientes; las pruebas DOM no miden tamaños ni desbordamientos.

Siguiente tarea concreta: recargar Nueva en TaleSpire y recorrer los paneles
propios de personaje a 320/440/640 px, claro/oscuro y teclado/táctil. Verificar
primero Editar y cambio de sección con borrador inválido, PG/dados/descansos,
recursos de clase, preparación/lanzamiento, transferencia de objetos/monedas e
iniciativa nativa. Repetir conflicto de resumen con dos clientes. Ajustar los
editores compartidos por módulo con esa evidencia, manteniendo esta presentación
y los comandos compartidos; continuar cualquier revisión de diseño en el único
HTML canónico, sin copiar sus operaciones sintéticas.

### Entrega anterior: Nueva operativa dentro de TaleSpire · 2026-11-15

El usuario confirmó que quiere usar «Nueva» dentro del juego con su campaña
real. Se amplía el piloto: Ficha, Acciones, Conjuros, Equipo y Más leen la
campaña activa, sin datos del prototipo. Conjuros resuelve también definiciones
oficiales y de campaña mediante los mismos resolutores de Actual, sin modificar
las definiciones almacenadas ni el checksum al consultar.

- Acciones → Jugar, Conjuros → Preparar/Lanzar y Equipo → Gestionar abren
  paneles operativos integrados, enfocados en la entidad elegida. Reutilizan
  `BrowserApp`, `CampaignApplication` y los servicios de la ejecución actual;
  conservan reglas de clase, tiradas, recursos, transferencias y persistencia.
  Los formularios completos conservan su presentación anterior dentro de un
  ShadowRoot; todavía no se ha rediseñado cada formulario.
- Editar, PG, descansos, recursos de rasgos, progresión, notas, extras,
  comerciantes y biblioteca tienen acceso a los controles existentes. Las
  condiciones comunes usan directamente los comandos compartidos de campaña.
  Personajes del GM incluye las mismas secciones; combate/contenido/herramientas
  abren `GmApp` con su runtime real. Hay acceso a creación sin campaña/personaje.
- El cierre espera operaciones pendientes y guarda el formulario de ficha; los errores
  mantienen el borrador abierto. Un cambio remoto de la misma ficha conserva
  el borrador y bloquea guardar sobre la revisión nueva; permite descartarlo
  explícitamente y recargar. Se conserva el bloqueo con 0 PG, curación y muerte.
- Se transfieren los estados locales de ventaja/desventaja e inspiración al
  panel y de vuelta tras consumirlos. Se liberan suscripciones al cambiar de
  interfaz; Nueva conserva un único respondedor de consultas del GM.
- Actual sigue por defecto y la elección es local. El HTML canónico continúa
  siendo sintético, autónomo y separado de la campaña; no se cambia en esta
  iteración. No se modifica `.localstorage/` ni Toolset.

Validación específica: **12 pruebas de comportamiento** en `next-live.test.ts`
usan las factorías de producción, ambos controladores y un repositorio en
memoria. Cubren equipado, espera de escritura, guardado inválido/corregido,
conflicto remoto y descarte, transferencia entre dos fichas, condiciones,
espacios/concentración, tiradas reales con modo transitorio, curación a 0 PG,
catálogo sin escrituras, limpieza de suscripciones y controles GM.
Pasaron **66 pruebas en siete archivos** (`next-live`, `next-interface`,
`next-play`, `interface-views`, `interface-startup`, `interface-build`,
`ui-prototype`), typecheck y build con
`npm run build:v2 -- --emptyOutDir=false`. Se conserva el aviso de chunks
grandes. Suite V2 completa: **1511 pruebas en 172 archivos**, con
`npm run test:v2 -- --maxWorkers=2 --testTimeout=20000`, pasó; también
`git diff --check`. La selección final de 66 pruebas se repitió tras los
últimos ajustes de recarga de catálogo y títulos de panel.
Las pruebas DOM no sustituyen la revisión del WebView de TaleSpire.

Siguiente tarea concreta: recargar el symbiote, seleccionar Nueva y comprobar
en TaleSpire los paneles a 320/440/640 px, teclado/táctil, temas claro/oscuro,
tiradas nativas, descansos y reglas de clase. Con dos clientes, comprobar
sincronización y conflicto de borradores. Después, trasladar progresivamente
los formularios al diseño compacto manteniendo los mismos comandos y estas
pruebas; no introducir reglas ni datos del prototipo en la aplicación.

### Historial de presentación (antes de habilitar los paneles operativos)

### Escuela en tooltip y tarjetas de Acciones compactas

Se aplica el feedback siguiente en Nueva y en el único HTML canónico:

- Se retira el nombre visible de escuela junto al nombre del conjuro. Su icono
  conserva color y pasa a ser una ayuda enfocable, con nombre accesible y
  tooltip «Escuela: …». El nivel/Truco permanece visible. Si falta escuela,
  la ayuda dice «Escuela sin registrar»; escuelas desconocidas conservan su
  texto registrado y el icono neutro. El foco del icono se restaura al recibir
  cambios. Tamaño 24 px para mouse y 44 px táctil, con columna propia adaptada.
- Acciones adopta la misma cabecera y franja de cifras/controles de Conjuros
  y Equipo: padding 6 × 8 px, separación entre tarjetas 4 px, activación junto
  al nombre y datos sin sangría de 38 px. Los botones sintéticos del HTML van
  en la misma franja; las acciones sin cifras/controles no reservan esa fila.
- Se conservan alcance, ataque/daño, colores, tooltips y reglas desplegables.
  No se añaden acciones reales: Nueva conserva consulta y el HTML sus operaciones
  sintéticas; Actual por defecto y preferencia local intactas.

Validación: **48 pruebas en cuatro archivos** (`next-interface`, `next-play`,
`ui-prototype`, `interface-build`), typecheck, build con
`npm run build:v2 -- --emptyOutDir=false` y `git diff --check` pasaron.
Se ampliaron comprobaciones existentes de la ayuda de escuela, nombre accesible,
foco/recepción, Escape local y controles de Acciones en la franja compacta.
Sin iconos nuevos (97), cambios de reglas, campañas ni Toolset. Se conserva
el aviso de chunks grandes. No se repitió la inspección visual limitada por
el host de navegador; las pruebas DOM no miden alturas ni desbordamientos.

Siguiente paso: recargar Nueva y el prototipo; revisar el icono de escuela con
mouse/teclado/táctil, nivel visible y Acciones a 320/440/640 px, con activación
y nombres largos, ataques con varias cifras y acciones sin ataque/daño.
Confirmar foco, contraste y envoltura antes de otra reducción de dimensiones.

### Menos espacio muerto en tarjetas de Conjuros y Equipo

Se aplica el ajuste de densidad solicitado en Nueva y en el único HTML canónico.
Cada tarjeta queda en dos conjuntos: cabecera y una franja flexible que reúne
estados, cifras/cargas y, en la maqueta, sus controles sintéticos. Los antiguos
contenedores de estados/cifras usan `display:contents` dentro de esa franja:
no reservan filas ni la sangría izquierda de 38 px. Se conservan todos sus
datos, nombres accesibles y tooltips.

- Padding de tarjeta 6 × 8 px, icono de 24 px y separación entre tarjetas 4 px.
- Escuela/tipo junto al nombre cuando cabe; Equipo conserva cantidad a la
  derecha. Los nombres largos pueden envolver sin altura fija ni recorte.
- Franja con separación 4 × 8 px, sin márgenes independientes para cada grupo.
  Los botones del HTML comparten esa franja, a la derecha, con altura mínima
  de 26 px para mouse. Si no cabe el contenido, envuelve de forma natural.
- Se mantienen cifras a 12 px, nombres a 13 px, detalles desplegables y áreas
  táctiles de al menos 44 px. Acciones conserva su distribución anterior.

Validación: typecheck, **48 pruebas en cuatro archivos** (`next-interface`,
`next-play`, `ui-prototype`, `interface-build`), build con
`npm run build:v2 -- --emptyOutDir=false` y `git diff --check` pasaron.
Un DOM simulado confirmó dos hijos directos (detalle y franja), padding,
flex/gaps y controles dentro de la franja en las dos clases de tarjeta. Esto
no mide altura real ni permite afirmar un porcentaje de reducción. Sin iconos,
reglas ni comandos nuevos; campañas y Toolset intactos. Persiste el aviso de
chunks grandes y la limitación previa de inspección visual del navegador.

Siguiente paso: recargar el prototipo y Nueva; revisar Conjuros/Equipo a
320/440/640 px, nombres/tipos largos, varios estados, todas las cifras/cargas,
botones, detalles abiertos y táctil. Confirmar densidad y saltos de línea con
capturas reales antes de reducir fuentes o añadir otra distribución.

### Equipo: inventario compacto, estados y carga

Se aplica el pedido del usuario en Equipo de Nueva y del único HTML canónico:

- Filas con icono/borde por categoría, nombre y cantidad visible. Armas en
  rojo suave, defensas en azul, consumibles/equipado en verde, objetos mágicos
  y sintonización en violeta, otros/sin identificar neutros. Estado y categoría
  tienen iconos/texto además del color. Descripción y propiedades desplegables.
- Cabecera compacta con monedas y carga transportada; Nueva muestra las
  denominaciones registradas y usa `projectInventory` para peso/capacidad.
  Barra acotada con total real accesible y sobrecarga roja; sin reglas propias
  de capacidad. El peso unitario del HTML es dato sintético que viaja con sus
  objetos al transferir, separado de las reglas/datos de la aplicación.
- Peso, valor unitario registrado y cargas disponibles a la vista cuando
  corresponde. Las cargas tienen contador/barra y estado agotado. Equipado,
  guardado, sintonizado, sin sintonizar y efecto activo son estados distintos.
- Búsqueda y siete filtros locales con contador en una barra a 4 px. Mágico
  usa categoría/propiedad/requisito de sintonización registrados; puede coincidir
  con otra categoría sin duplicar filas. Se omiten existencias de cantidad cero.
- Se proyecta con `unidentifiedItemView` **antes de buscar, clasificar y contar**.
  Los objetos sin identificar conservan nombre/apariencia públicos, cantidad y
  peso; no revelan valor, capacidades, cargas ni estados privados por filtros,
  etiquetas o tooltips. El GM del HTML conserva sus controles de identificación.
- Actualizaciones conservan filtros, detalles abiertos, foco y cursor. Nueva
  conserva consulta para equipar/sintonizar/usar/transferir/monedas. El prototipo
  conserva esos recorridos sintéticos con controles compactos y ayudas; no se
  habilitan comandos reales ni se copian sus operaciones simplificadas.

Implementación: `next-equipment.ts`, `next-app.ts`, `next.css` y HTML canónico.
Validación: typecheck, **48 pruebas en cuatro archivos** (`next-interface`,
`next-play`, `ui-prototype`, `interface-build`), build con
`npm run build:v2 -- --emptyOutDir=false` y `git diff --check` pasaron.
Se comprobaron ocultación en filtros/búsqueda, categorías, monedas, cantidad,
carga/sobrecarga, cargas agotadas, inventario vacío, actualizaciones/foco,
ausencia de escrituras y recorridos sintéticos de equipado/sintonía/uso,
transferencia, monedas y deshacer. Sin iconos nuevos (97), reglas nuevas,
cambios de campañas ni Toolset. El build conserva el aviso de chunks grandes.

Límite: sigue pendiente inspección visual en navegador/TaleSpire; no se
repitió el intento de host indisponible ni se midió layout con las pruebas DOM.
Siguiente paso: revisar Equipo a 320/440/640 px, claro/oscuro, con nombres y
saldos largos, varios estados, cargas 0/máximo, sobrecarga e inventario vacío.
Comparar peso/capacidad/monedas con Actual y confirmar que buscar la identidad
privada o filtrar Mágico no revela objetos sin identificar. Revisar teclado,
tooltips y táctil antes de continuar con Más o conectar operaciones reales
mediante comandos compartidos y pruebas de comportamiento.

### Conjuros: escuelas, espacios y estados compactos

Se aplica el pedido siguiente del usuario en Nueva → Turno → Conjuros y en
Conjuros del único HTML canónico:

- Misma estructura compacta de Acciones: icono/borde por escuela, nombre,
  nivel y escuela, con reglas desplegables. Ocho escuelas con paletas
  claro/oscuro e iconos oficiales existentes; escuela ausente/desconocida
  conserva un tratamiento neutro sin deducirla del nombre del conjuro.
- Preparado en verde, sin preparar neutro, concentración con C violeta y
  ritual con R azul, siempre con nombres accesibles/tooltips locales.
  Los conjuros que no requieren preparación se distinguen mediante su ayuda;
  no se equipara preparación con disponibilidad real para lanzar.
- Espacios disponibles/máximos con barra proporcional, vacíos resaltados y
  nombre accesible. Nueva usa `projectEquipmentSpellSlots`, incluyendo las
  capacidades/restauraciones existentes, sin escribir contadores.
- Búsqueda local por nombre/escuela/descripción, filtros por nivel (0–9 según
  datos presentes) y preparación en una barra con 4 px de separación. Estados
  vacíos con Limpiar filtros. Contadores excluyen conjuros de objetos sin identificar.
- Tiempo, alcance, duración, ataque o CD y daño/curación a nivel base quedan
  visibles cuando están registrados. Valores de Nueva mediante
  `projectSpellcasting`, `projectSpellDamageExpression` y `spellPersonalInfo`;
  curación verde y daño rojo suave. No se inventan cifras para fichas sin
  definición, ni se reconstruye un desglose de aportes que falta en el dominio.
- Actualizaciones conservan filtro, detalle abierto, foco y cursor de búsqueda.
  Nueva sigue en consulta para preparar/lanzar. El HTML conserva preparación,
  catálogo, lanzamiento/ritual y gasto de espacios sintéticos; sus reglas y
  datos no se copian a la aplicación. Actual por defecto y elección local intactas.

Implementación: `next-spells.ts`, integración en `next-app.ts`, `next.css` y
HTML canónico. Validación: typecheck, **46 pruebas en cuatro archivos**
(`next-interface`, `next-play`, `ui-prototype`, `interface-build`),
`npm run build:v2 -- --emptyOutDir=false` y `git diff --check` pasaron.
Se verificaron cifras proyectadas, CD y etiqueta de salvación, curación,
espacios agotados, nivel 9, búsqueda sin tildes, filtros/vacíos, datos ausentes,
actualización/foco, protección de identidad y preparación/ritual/gasto sintéticos.
Sin SVG nuevos (97 oficiales), cambios de reglas, campañas ni Toolset.
El build mantiene el aviso conocido de chunks grandes.

Límite: sigue pendiente inspección visual en navegador/TaleSpire; no se
repitió el intento de host indisponible ni se presentan pruebas DOM como layout.
Siguiente paso: revisar Conjuros en el prototipo y Nueva a 320/440/640 px,
claro/oscuro, nombres/duraciones largos, preparación/ritual/concentración,
escuelas desconocidas y varios niveles de espacios agotados. Comparar
ataque/CD/daño con Actual, incluidos trucos escalados, distintas características
y conjuros de objetos identificados. Confirmar densidad/tooltips/foco/táctil
antes de extender el diseño o habilitar preparación/lanzamiento reales con
comandos compartidos y pruebas de comportamiento.

### Corrección de espaciado en la barra de Acciones del prototipo

La captura del usuario muestra demasiado espacio entre filtros y modos d20.
Se agrupan en una misma barra con separación de 4 px; Ventaja/Desventaja y sus
candados pasan a una fila flexible alineada a la derecha, con salto si falta
ancho. Se anula en ese contexto la posición de grid heredada de Ficha y se
conservan sus tamaños táctiles. Solo cambia el HTML canónico: Nueva mantiene
Acciones en consulta y no tiene esos controles de ejecución.

Validación: **18 pruebas del prototipo** y `git diff --check` pasaron. Un DOM
simulado confirma la barra compartida y estilos calculados; no mide el layout
real. Sin iconos ni reglas nuevos. No se hizo build de la aplicación para este
ajuste exclusivo de la maqueta. Siguiente paso: volver a abrir Acciones en el
prototipo y revisar el espacio a 320/440/640 px, conservando los candados y el
área táctil. La inspección visual posterior al ajuste sigue pendiente.

### Acciones: categorías visuales y cifras compactas

Se aplica el siguiente pedido del usuario en Nueva → Turno → Acciones y en
la sección Acciones del único HTML canónico:

- Filas compactas con icono, nombre, activación y borde lateral según categoría:
  ataque rojo suave, acción ámbar, adicional verde azulado, reacción violeta y
  otras neutras. El color se acompaña de icono y texto; hay paletas claro/oscuro.
- Filtros locales con nombre/icono/contador y selección subrayada. Respetan las
  categorías guardadas, incluidas acciones con varias categorías, sin duplicar
  filas. No representan acciones gastadas ni cambian la economía del turno.
- Alcance, bono de ataque, expresión/tipo de daño visibles sin desplegar; se
  omiten las cifras que no corresponden. Ataque y daño se obtienen de
  `projectActionAttackModifier`/`projectActionDamageBonus`, compartidos con Actual.
  Los tooltips identifican el total y la falta de desglose de aportes, sin
  inventar procedencia. Descripción, propiedades y tipo de arma se despliegan.
- Se mantiene la consulta en Nueva: el rótulo Consulta y su ayuda remiten a
  Actual para tirar o gastar recursos. La maqueta ofrece tiradas/gasto de cargas
  sintéticos separados, ejemplos de ataque cuerpo a cuerpo/a distancia,
  adicional, reacción y objeto; no agrega tiradas/daño a acciones sin ellos.
- Los objetos sin identificar tampoco revelan acciones en los contadores.
  Al recibir cambios se conservan filtro, descripción abierta y foco en cifras
  o controles existentes. No hay escrituras de campaña por filtrar/consultar.

Implementación en `next-actions.ts`, `next-app.ts`, `next.css` y el HTML canónico.
Validación: typecheck, **44 pruebas en cuatro archivos** (`next-interface`,
`next-play`, `ui-prototype`, `interface-build`) y build con
`npm run build:v2 -- --emptyOutDir=false` pasaron; se conserva el aviso de chunks
grandes. Se probaron filtros y vacíos, cifras recibidas, lectura/foco, protección
de objetos sin identificar, tooltips offline y cargas/deshacer sintéticos.
Sin iconos nuevos (97 oficiales), cambios de reglas, campañas ni Toolset.

Límite: no se repitió el acceso al navegador que acababa de informar host
indisponible. Las pruebas DOM no validan dimensiones reales, contraste visual
ni TaleSpire. Siguiente paso: recargar Nueva → Turno y revisar Acciones a
320/440/640 px en claro/oscuro: nombres/alcances largos, categorías combinadas,
listas vacías, detalles, teclado/tooltips y controles táctiles de 44 px.
Comparar ataque/daño con Actual en la misma ficha. Revisar también las
salvaciones de muerte de la iteración anterior antes de continuar con Conjuros
o conectar nuevas acciones mediante comandos compartidos.

### Salvaciones de muerte: recorrido visual hacia muerte y vida

Se aplica el pedido del usuario en Nueva y en el único HTML canónico:

- Panel con borde rojo, acento lateral y fondo rojo tenue; se retiran los
  párrafos explicativos. El título y los contadores conservan lectura directa.
- Calavera roja a la izquierda y corazón verde a la derecha. Son los controles
  para registrar fallo/éxito, con nombre accesible y tooltip local. Tres flechas
  por lado se llenan desde el centro (0 PG) hacia su extremo; las completadas
  incluyen cruz/check para distinguir el estado además del color.
- Reinicio con icono en la esquina superior. Curación separada debajo; Nueva
  conserva su campo de PG y comando compartido. En el HTML abre su diálogo
  sintético. Controles de resultado de 38 px para mouse y 44 px en táctil.
- Sin cambios de reglas ni comandos: a 0 PG continúan las restricciones;
  tres fallos cierran los incrementos y el tercer éxito recupera 1 PG de forma
  atómica. Actual sigue predeterminada y la preferencia sigue siendo local.

Validación: typecheck, **42 pruebas en cuatro archivos** (`next-play`,
`next-interface`, `ui-prototype`, `interface-build`), build minificado con
`npm run build:v2 -- --emptyOutDir=false` y `git diff --check` pasaron.
Se ampliaron pruebas existentes para marcas, orden muerte/vida, nombres
accesibles, tooltips offline, reinicio, contadores resueltos y tercer éxito.
Sin iconos nuevos: se conservan los 97 SVG oficiales del prototipo.
No se modificaron campañas ni Toolset. El build conserva el aviso de chunks grandes.

Límite: el host de navegador volvió a informar que no está disponible. No se
afirma inspección visual, medición de layout ni pruebas en TaleSpire/dos clientes.
Siguiente paso: recargar Nueva → Ficha con un personaje de prueba a 0 PG;
revisar el panel a 320/440/640 px en claro/oscuro, con estados 0/0, 1/2 y
0/3, foco/tooltips y controles táctiles. Confirmar legibilidad de las flechas,
curación y desaparición del panel al tercer éxito antes de retocar dimensiones.

### Distribución definitiva 1.0.45 y changelog acumulado

Se consolidó la entrega completa en 1.0.45. La aplicación y sus pruebas no
cambian respecto del commit de la 1.0.44; se actualizan versión, distribución
y documentación. El changelog solicitado está en
`CHANGELOG_1.0.43_TO_1.0.45.md`, tomando como base la publicación 1.0.43
(`e14a223`) e incluyendo identificación de objetos, comerciantes, invocaciones
y el rediseño posterior. El ZIP incorpora tanto `CHANGELOG.md` como
`RELEASE_NOTES.md` con las notas acumuladas.

Los 66 pendientes encontrados al iniciar esta entrega eran exclusivamente
assets generados sin seguimiento, no fuentes omitidas. `.gitignore` ahora
excluye assets no versionados de `dist-v2/assets/`; los ya versionados siguen
siéndolo. Se conserva todo en disco por los posibles bloqueos de TaleSpire y
se añaden explícitamente con `git add -f` los nueve assets del manifest vigente.
El procedimiento queda documentado en README. Los ZIP excluyen builds obsoletos.

Validación repetida: typecheck, 54 pruebas de interfaz/build en siete archivos,
build de producción, ocho imports locales resueltos y 18 entradas del ZIP
comparadas byte a byte. Registro/SHA256: `release-1.0.45-validation.json`.
La regresión completa de la misma aplicación sigue respaldada por las 1501
pruebas pasadas y tres omitidas de la 1.0.44; no se presenta como repetida.
Se prepara commit en `main` y etiqueta `v1.0.45`. No se modifican campañas ni
Toolset; las comprobaciones visuales y de dos clientes reales siguen pendientes.

### Distribución 1.0.44 para mod.io

Versión incrementada a 1.0.44 con changelog y paquete
`release/Talespire_CharSheet-1.0.44-modio.zip`. El empaquetador ahora usa el
manifest del build vigente para incluir los módulos/CSS diferidos de Actual,
Nueva y el asistente, sin arrastrar assets históricos. `script.js` importa el
entry en su ruta original, preservando sus imports relativos. Se distribuye
también la licencia SVG y se conserva el canal público de comunicación.

Validación de entrega: typecheck, **1501 pruebas pasadas y 3 omitidas en 175
archivos**, build de producción, ocho imports locales resueltos y 16 entradas
del ZIP verificadas byte a byte. Registro y SHA256 en
`release-1.0.44-validation.json`. Se prepara la entrega en `main`, solicitada
por el usuario; el remoto anterior solo tenía `master`. No se cambia la
preferencia predeterminada de Actual ni se considera completada la inspección
visual/dos clientes reales. La siguiente tarea sigue siendo la revisión de
Ficha dentro de TaleSpire descrita abajo.

### Última revisión: bloque compacto dentro de Ficha

Se replanteó la distribución con el feedback de densidad y se incorporó la
última corrección del usuario: **todo el bloque desde nivel hasta Desventaja
pertenece a Ficha, no a la cabecera común**. Nueva y el único prototipo HTML
mantienen la misma separación. La cabecera conserva selector, Editar y Más
opciones en todas las secciones; se retira la clase debajo del nombre y el
título general de la vista deja de ocupar espacio visual en Nueva.

- Ficha empieza con una sola superficie: nivel/PG/CA/iniciativa/velocidad en
  una fila, seguida por identidad y controles en una franja compartida.
  Las cifras secundarias ya no tienen recuadros individuales; PG conserva
  prioridad tipográfica, temporales y barra/borde/fondo verde→rojo.
- Identidad muestra los valores presentes, en orden raza/subraza, clase/subclase,
  trasfondo y alineación, con separadores discretos. No hay título ni etiquetas
  visibles por campo. Los nombres de los campos siguen en tooltips locales y
  etiquetas de lectura accesible; los vacíos no crean celdas «Sin registrar».
  Si no hay ningún dato se muestra una sola línea. Jugador pasa a Más opciones.
- Inspiración conserva nombre y estado en una sola línea. Descanso y
  Competencia conservan texto visible, sin iconos redundantes. Los tres se
  acomodan juntos con altura de **26 px para mouse**, compartiendo área con
  la identidad. Ventaja/Desventaja permanecen apiladas a la derecha, con
  candados compactos y sus estados verde/rojo. En táctil se conservan 44 px.
- Por debajo de 400 px, identidad ocupa el ancho disponible encima de los
  controles; no se parte la fila de nivel/PG en las dos filas anteriores.
  Los valores largos de identidad pueden envolver, velocidad conserva su
  tooltip completo. No se impone una altura fija que oculte texto.
- Equipo, Turno, Más y las secciones GM fuera de Personajes no repiten este
  bloque. La Ficha del personaje consultado por el GM sí lo incluye. Las
  actualizaciones recibidas en otra sección aparecen al regresar a Ficha.

Validación: typecheck, **54 pruebas en 7 archivos** (17 del HTML offline),
regresión del CSS minificado y `npm run build:v2 -- --emptyOutDir=false` pasaron.
Las comprobaciones existentes cubren ahora la ubicación exclusiva en Ficha,
cabecera única, navegación/recepción de PG, ayudas y conservación de comandos.
Un DOM simulado resolvió los controles de 26 px, etiquetas fuera del flujo y
las columnas declaradas; no mide layout real ni interpreta completamente
`light-dark()`/`color-mix()`. No se afirma medición de altura total o ausencia
de desbordamientos en la WebView. Persiste la limitación previa de captura de
navegador; no se repitió el intento bloqueado. Inspección real pendiente.
Sin iconos nuevos, cambios de reglas, datos de `.localstorage/` ni Toolset.

Siguiente paso: recargar Nueva → Ficha y revisar el bloque a 320/440/640 px,
con temporales, nombres/subclases largos, datos ausentes y modos activos.
Comprobar que al salir de Ficha solo persisten selector/Editar/Más opciones;
revisar foco, tooltips, contraste y táctil antes de ajustar más dimensiones.

### Entrega anterior: identidad común, etiquetas y colores de estado

Se aplicó el feedback en Nueva y en el único HTML canónico:

- Inspiración muestra su nombre y, debajo, Inactiva/Disponible/En uso; conserva
  los tres estados y comandos. Descanso y Competencia tienen etiquetas visibles.
  Inspiración pasa a 44 px de alto y ancho flexible para alojar ambas líneas.
- Ventaja está encima de Desventaja. Texto, borde y fondo activo usan verde y
  rojo respectivamente, también en los candados. La tira se redistribuye a
  560/380 px para mantener legibles las etiquetas.
- PG incorpora barra accesible de porcentaje y el mismo color en borde/fondo
  de la tarjeta: verde al 100%, amarillo al 50%, rojo al 0%, con transición por
  proporción. Los temporales siguen separados y no ocultan daño. Máximo cero,
  valores negativos y sobre el máximo quedan acotados al representar la barra;
  no se modifican los valores de la campaña para dibujarla.
- Selector, Editar y Más opciones pertenecen a la cabecera común, incluida la
  navegación GM. Editar general y Descanso conservan su disponibilidad en Actual.
  Más opciones permite elegir y guardar el color del personaje usando el campo
  existente y `CampaignApplication.editCharacter`, revisión y checksum. El color
  identifica el marco/fondo del selector y el nombre, con el tema de contraste
  existente; las opciones también llevan el color de cada personaje. No hay
  migración ni preferencia global de color. Los lectores sin adaptador de juego
  no pueden guardar; se conservan las restricciones a 0 PG y durante operaciones.
- Ficha añade Identidad del personaje, con pares Raza/Subraza, Clase/Subclase,
  Trasfondo/Alineación y Jugador. Las etiquetas están arriba de los valores,
  la lectura sigue filas y los nombres largos pueden ocupar varias líneas.
  Los datos ausentes dicen Sin registrar. La maqueta también permite editar
  estos campos sintéticos; no se copió ese editor a la aplicación.

Validación: typecheck y **54 pruebas en 7 archivos** pasaron, incluidas las
17 de la maqueta offline, guardado/recarga de color, doble envío, conflicto sin
sobrescribir cambios remotos, cabecera en todas las secciones de jugador/GM,
identidad y recepción de PG sin escrituras. Pasó la regresión del CSS aislado
en build minificado. `npm run build:v2 -- --emptyOutDir=false` compiló y actualizó
`dist-v2`; mantiene el aviso conocido de chunks grandes. Los 97 SVG oficiales
no cambian. No se modificó `.localstorage/` ni Toolset.

Límite visual: el host de navegador no está disponible. Computer Use detuvo
el acceso nativo a Chrome porque no pudo determinar con certeza su URL actual.
No se eludió el bloqueo ni se afirma inspección visual, medición de layout o
validación en la WebView. No se repitió toda la suite de reglas ni dos clientes
reales. Siguiente paso: recargar Nueva y revisar esta cabecera y la sección de
identidad a 320/440/640 px, guardado de color en dos personajes, PG altos/bajos,
nombres largos y menús con teclado. Ajustar con evidencia del juego.

### Entrega anterior: cabecera compacta y estados visuales de inspiración

Se aplicó el feedback de tamaño/jerarquía en Nueva y en el HTML canónico, sin
cambiar cálculos ni comandos. Cabecera en dos conjuntos: nivel/PG/CA/iniciativa/
velocidad y una tira de inspiración/descanso/competencia/modos de tirada.

- Nivel vuelve al aro de **54 × 54 px** de Actual. Desaparece la tarjeta grande
  y el detalle de PX permanente: actuales, faltantes y tramo están en tooltip
  y en el panel que se abre tocando el aro. Se mantienen agregar PX, umbral,
  resaltado, nivel máximo y asistente de subida. Cuando corresponde aparece un
  acceso pequeño de subida con icono y nombre/tooltip completo. El panel no
  desplaza la ficha; Escape lo cierra devolviendo foco y clic fuera lo cierra.
- Inspiración de **100 × 36 px** con icono y estado visible: Inactiva, Disponible,
  En uso. Disponible usa fondo al 25% del acento y borde; En uso usa fondo pleno,
  texto de contraste y estrella rellena. No muestra la acción en su texto visible;
  el tooltip explica qué hará el próximo clic. El ciclo de tres estados y el
  consumo de inspiración siguen usando la misma lógica. `aria-pressed` expresa
  disponibilidad (también true al estar preparada); `data-inspiration-state`
  distingue inactive/available/armed. No usar aria-pressed como único indicador
  de si está armada.
- PG conserva prioridad tipográfica. CA, iniciativa y velocidad comparten
  icono/etiqueta corta/cifra en superficies de 54 px de alto. El texto largo de
  velocidad se recorta visualmente, con valor completo en su ayuda. Descanso
  usa solo luna con nombre accesible/tooltip (sigue disponible en Actual).
  Competencia usa icono y cifra. Modos y candados mantienen altura uniforme.
- En panel estrecho se reparten filas conservando orden; a 400 px o menos los
  modos pasan a su propia fila. A 380 px o menos nivel ocupa una columna y PG
  encabeza las tres cifras secundarias. Los controles táctiles mantienen 44 px;
  el acceso de subida queda debajo del aro para no taparlo.

Comprobaciones: typecheck y **82 pruebas en 8 archivos** pasaron, incluidas
regresión de Actual, funciones de Ficha, panel de experiencia/teclado sin
escrituras, estados de inspiración y CSS aislado del build minificado. Un DOM
simulado con los estilos del HTML resolvió aro 54 × 54 y botón 100 × 36, panel
cerrado por defecto; esto no sustituye medición ni inspección en la WebView.
`npm run build:v2 -- --emptyOutDir=false` pasó y dejó la cabecera actualizada
en `dist-v2`, con verificación del entry y los controles de producción.
No hay iconos nuevos (97), cambios de
reglas, modificaciones de `.localstorage/` ni trabajo sobre Toolset.

Siguiente paso: recargar Nueva y revisar la cabecera en el ancho habitual del
juego: tres estados de inspiración, tooltip/desplegable de nivel, temporales y
velocidad larga. Ajustar con capturas reales antes de ampliar funcionalidades.

### Entrega anterior: nivel/PX, inspiración, modos d20 y salvaciones de muerte funcionales

El usuario pidió las funciones de Actual en la nueva Ficha. Se habilitó esta
capa de interacción explícita, sin cambiar la preferencia predeterminada ni la
UI elegida por otros clientes. Nueva se rotula ahora «en pruebas», no «consulta».
La etiqueta visible Modificador se retiró de la maqueta (ya no existía en Nueva).

- Nivel: indicador mayor con aro/barra, PX actuales/faltantes y límites del nivel.
  Se resalta al alcanzar el umbral y muestra Subir de nivel. Agregar PX usa
  `CampaignApplication.editCharacter`; no adelanta niveles automáticamente.
  Se reutiliza `openCharacterBuilder` y `advanceGuidedCharacter`, con revisiones
  y checksum del momento de apertura. Fichas sin builder y nivel 20 conservan
  los límites existentes. El asistente mantiene elecciones/draft y cancelar no
  modifica campaña; su CSS propio permite usarlo sin cargar la hoja Actual.
- Inspiración mayor: Activar (persistente), Usar (armado local), Desactivar.
  Una prueba de habilidad, característica o salvación usa inspiración preparada
  y la consume mediante el comando compartido, sin mostrar resultados al pie.
- Ventaja/desventaja: botones con candados oficiales. Un modo desbloqueado se
  consume tras aceptar una solicitud de dados; bloqueado persiste por personaje
  en esa sesión hasta desbloquear. Se combinan con ajustes de dominio e inspiración
  usando las mismas funciones de Actual. El fallo de envío conserva los estados.
- 0 PG: panel de éxitos/fallos/reinicio y Curar. Bloqueo visual y de controlador
  para todas las demás operaciones de personaje, incluso con eventos forzados.
  Las lecturas y navegación siguen disponibles. Al sanar desaparece el panel.

**Cambio de comportamiento pedido por el usuario:** el comando compartido nuevo
`record-death-save` suma un éxito/fallo. El tercer éxito recupera 1 PG y limpia
los contadores en una única revisión/escritura. Se usa también en los botones
de Actual; no es solo decoración ni la regla previa de estabilizar a 0 PG.
No se ejecuta al leer datos guardados ni retroactivamente. Los contadores
resueltos no aceptan más incrementos; Curar continúa disponible. La sección
reproduce los controles manuales de Actual; no se añadió un d20 automático de muerte.

Implementación: `character-play-controls.ts` extrae y conserva las exportaciones
anteriores de BrowserApp (PX, modos y dados de condiciones); ambas vistas usan
esas funciones. `NextAppOptions.play` es un adaptador opcional de tres comandos
compartidos y DiceRoller; sin él, NextApp sigue siendo lector. Las fábricas de
jugador/GM sí lo conectan. Campos de ficha y metadatos salen del dominio real,
sin usar la lógica sintética del HTML. Ataques/conjuros, edición general,
descansos y condiciones mutables continúan en Actual.

Se bloquean clics duplicados mientras una operación está pendiente. Un conflicto
refresca la lectura y muestra error, sin repetir dados ni comandos. Si los dados
ya fueron aceptados pero falla consumir inspiración, el armado local se quita
para no aplicarla automáticamente otra vez. Cancelar una bandeja ya aceptada
no restaura estados: se conserva el momento de consumo de Actual.
Cambiar campaña limpia modos/armado, y una actualización que quita inspiración
también desarma el personaje. Al cambiar de interfaz/recargar se pierden los
estados transitorios de sesión, como en Actual; la inspiración guardada y PX persisten.

La maqueta única se actualizó en el mismo archivo con estos estados sintéticos.
Sprite y bundle pasan a 97 SVG oficiales (candados añadidos), sin dependencias
externas. No se modificó `.localstorage/` ni Toolset.

Validación terminada: typecheck y 103 pruebas en 12 archivos pasaron, incluyendo
compatibilidad de Actual, progresión/PX, apertura/cancelación del asistente,
inspiración/modos temporales/bloqueados, fallo de dados, doble clic, conflictos,
restricciones a 0 PG, curación y tercer éxito atómico. La maqueta incluye 15
pruebas; se conserva la regresión del CSS minificado y los conflictos de subida
guiada. `npm run build:v2 -- --emptyOutDir=false` pasó y actualizó `dist-v2`.
No se repitió la suite completa de todas las clases en esta entrega. Sigue
pendiente la inspección visual en TaleSpire y la prueba con dos clientes reales.

Siguiente paso: recargar Nueva, revisar el indicador de PX, los estados de
inspiración/candado y el recorrido 0 PG → éxitos o curación → 1+ PG. Corregir
con feedback del juego; después priorizar iniciativa, ataques/conjuros o gestión
completa de PG/descansos mediante comandos compartidos, sin copiar reglas de la maqueta.

### Entrega anterior: Ficha rediseñada en Nueva, con datos reales y solo consulta

El usuario autorizó llevar el diseño al juego. Nueva incorpora la Ficha con
identidad/selector unificado, PG/temporales, CA con armadura, iniciativa,
velocidad, inspiración, condiciones, atributos/salvaciones emparejados,
habilidades por característica/alfabeto y lectura por columna, pasivas, recursos
registrados, espacios de conjuro, dados de golpe, competencias/idiomas y rasgos.
Se mantienen los colores por atributo y sus fondos tenues. Iconos oficiales
locales (95 SVG, licencia incluida) y tooltips propios, sin red ni visor externo.
El jugador inicia en Ficha; el GM accede desde Personajes y conserva Combate.

Esta entrega es de consulta: las celdas permiten foco/tooltip, no tiran dados;
edición, descanso y uso de recursos se indican como disponibles en Actual.
Las condiciones activas permanecen bajo el título al abrir/cerrar; las restantes
se muestran como catálogo de consulta sin activar/desactivar. Cambiar personaje,
sección o expandir condiciones no escribe en campaña. Actual continúa por defecto;
la elección local, el regreso y la sincronización de lectura no cambian.

`next-sheet.ts` usa `projectCharacterStatistics` para las cifras reales. La nueva
función de lectura `projectCharacterStatisticOrigins` vive en el mismo módulo
de dominio; no reemplaza ni altera los cálculos existentes. Identifica puntaje,
competencia/pericia/media competencia, bonos registrados, rasgos/equipo efectivos
y fuentes de clase compatibles. Una diferencia sin detalle queda marcada como
ajuste no desglosado; no se le inventa causa. No expone nombres de objetos sin
identificar, sin sintonía requerida, agotados o inefectivos. CA y velocidad usan
el registro real, sin reconstruirlos ni sumar dos veces cambios ya incorporados.
El desglose completo de esos registros y de máximos por nivel sigue pendiente.

Las actualizaciones remotas conservan selección, sección, condiciones expandidas,
descripciones abiertas, foco de estadística y posición de lectura. Los tooltips
se actualizan con los valores; sus listeners/observer se liberan al detener la vista.
El HTML canónico sigue siendo el único prototipo de diseño; no se incrusta su
estado sintético ni sus acciones en el juego.

Validación terminada para esta entrega:

- Typecheck y 40 pruebas de la entrega en 7 archivos pasaron: consulta, fuentes,
  maqueta, selector, arranque/carga aislada y CSS del build minificado.
- Regresión amplia V2 + integración: 1481 pruebas pasaron, 3 omitidas; una prueba
  existente de 54 combinaciones de Cazador superó su timeout explícito de 15 s
  bajo concurrencia (172 archivos pasaron, 1 omitido y ese archivo falló).
  Se repitió esa prueba aislada con un worker: pasó en 12,13 s. No se alteró el
  constructor ni se subió su timeout para ocultar el resultado original.
- `npm run build:v2 -- --emptyOutDir=false` pasó y actualizó `dist-v2/v2.html` y
  sus assets. Se verificó que el entry referencia la nueva vista con la Ficha y
  tooltips. La licencia completa de SVG se distribuye también en
  `dist-v2/third-party/lucide-LICENSE.txt`, copiada desde `public/third-party/`.
  El aviso conocido de chunks grandes no impidió compilar.
- No se modificó `.localstorage/`, Toolset ni se emitieron acciones de campaña.
  La inspección visual y dos clientes reales en TaleSpire siguen pendientes;
  la prueba con dos lectores DOM sí conserva estados locales independientes.

Siguiente paso concreto: elegir Nueva y recargar desde TaleSpire; jugador → Ficha,
GM → Personajes. Revisar densidad/iconos/tooltips con datos reales, panel estrecho
y cambios recibidos de Actual. Después ajustar la presentación y diseñar la primera
tirada mediante controlador compartido, sin habilitar comandos directos desde UI.

### Revisión anterior: procedencia de los valores numéricos en tooltips

Pedido vigente: el tooltip de una propiedad numérica debe explicar de dónde
sale su valor, no limitarse al nombre. Esto sustituye la regla anterior de
tooltips mínimos para cifras; condiciones y botones de acción conservan su nombre.
El HTML canónico muestra nombre y aportes por línea: Investigación +7 = +3 de
Inteligencia (puntaje 16) y +4 de competencia (nivel 10); las pasivas añaden la
base de 10. Se aplicó a atributos, salvaciones, habilidades, iniciativa, velocidad,
competencia, PG/CA, recursos de clase y espacios de conjuro; PG de acompañantes y
PG/CA del combate reutilizan las explicaciones. Los datos no accionables con
tooltip pueden recibir foco de teclado, sin convertirse en botones.

Se retiraron los modificadores fijos de habilidades/salvaciones del ejemplo.
`skillTraining`, `saveTraining` y `numberBonuses` representan fuentes explícitas
de datos sintéticos. Las proyecciones `skillValue`, `saveValue`, `passiveValue`,
`initiativeValue` y `abilityValue` alimentan cifra, explicación y tirada; editar
un puntaje o cambiar personaje recalcula los resultados coherentemente. Hay
soporte local para competencia/pericia y aportes positivos/negativos con nombre,
incluidos ajustes solo pasivos. No se implementó un motor de efectos de campaña.

Límite: CA, velocidad base, puntajes y máximos de PG/recursos del ejemplo estaban
guardados como escalares. Sus tooltips identifican el registro y avisan que falta
el desglose, sin inventar armaduras, raza, objetos o fuentes a partir del total.
PG actuales se explican como máximo menos pérdida; temporales como registro sin
origen detallado. El origen por nivel/equipo requerirá datos reales del dominio.

Validación: trece pruebas de la maqueta, typecheck y 511 checks locales pasaron.
Se verificaron edición con recálculo de habilidad/pasiva/salvación/tirada,
cambio de personaje/nivel, competencia/pericia, fuentes con signo, velocidad,
efectos solo pasivos y foco sin tiradas ni escrituras. SVG sin cambios (95).
No se hizo inspección visual, build ni cambios en la aplicación o la campaña.

Siguiente paso concreto: recargar `ui-redesign/compact-icon-sheet.html` y revisar
la legibilidad del desglose en Investigación, salvaciones, velocidad y pasivas.
Ajustar ese mismo HTML. Antes de trasladarlo a Nueva, inventariar las fuentes
que conserva el dominio y definir una proyección compartida con procedencia,
incluidos límites/reemplazos y permisos. Ver contrato en `UI_REDESIGN_PLAN.md`;
continúan pendientes las validaciones reales de recuperación. Actual sigue
siendo la interfaz de juego.

### Revisión anterior: operaciones directas de puntos de golpe

La ventana de PG del HTML canónico reemplaza el combo de operación y el botón
Aplicar por una cantidad y cuatro botones de icono: Curar (corazón/pulso verde),
Dañar (corazón roto rojo), Puntos de golpe temporales (escudo/+ azul) y Cancelar
(cruz neutra). Cada uno tiene nombre accesible y tooltip mínimo. Los tres primeros
aplican directamente la cantidad; cancelar descarta el ingreso sin modificar
datos ni pedir un segundo cierre. No hay un quinto botón de cierre en la cabecera.
Enter dentro de Cantidad no elige una operación implícita; los botones conservan
su activación por teclado. En ancho táctil pequeño pueden pasar debajo del campo.
El mismo formulario se usa en Ficha y para criaturas del combate GM.

Validación: once pruebas de la maqueta, typecheck y 511 checks locales de
interacción pasaron. Se comprobaron curación limitada al máximo, daño absorbido
por temporales, cancelación sin entrada de deshacer y aislamiento del combatiente.
Sprite actualizado a 95 símbolos oficiales. Falta revisión visual en navegador;
no se hizo build ni se modificó la aplicación real o datos de campaña.

Siguiente paso concreto: recargar `ui-redesign/compact-icon-sheet.html`, abrir PG
desde Ficha y revisar los cuatro iconos con el usuario. Ajustar el mismo archivo
si hace falta; después continuar la revisión de Ficha y las validaciones de
recuperación mediante comandos compartidos descritas en el plan. Actual sigue
siendo la interfaz de juego; las acciones de esta maqueta son sintéticas.

### Revisión anterior: fondo del color de cada característica

Las seis características tienen ahora un fondo tenue de su mismo color de texto,
mezclado al 12% con la superficie, siguiendo el resaltado de las condiciones
activas. Es una identificación visual permanente, no un estado de selección.
Se aplica a atributos; salvaciones y habilidades conservan sus fondos anteriores.
Las nueve pruebas de la maqueta pasaron; contraste calculado mínimo 5,15:1 entre
texto y fondo nuevo en claro/oscuro. Falta revisión visual. Siguiente paso:
recargar el mismo HTML y revisar el conjunto de Ficha antes de continuar con
las validaciones de recuperación pendientes. No se modificó la aplicación real.

### Patrón vigente: Ficha reorganizada y vistas previas de recuperación

El usuario aprobó reorganizar Ficha, pidió retirar el resultado visible de las
tiradas y quiere prever qué recuperará cada personaje con descansos/Recuperación
arcana. Se aplicó en el mismo HTML autónomo, sin modificar la aplicación real.

La cabecera unifica nombre/selector, clase y nivel; lápiz para edición y menú
con modo Juego/Edición, subida de nivel y progresión. Se retiró el selector
duplicado de Ficha y la fila grande de botones de edición/nivel/iniciativa.
PG conserva protagonismo y temporales visibles; CA, iniciativa y velocidad son
datos compactos a su lado. Tocar PG abre su gestión y la iniciativa tira desde
su propio valor. Inspiración es un icono resaltable; descanso y bono de competencia
quedan juntos. En panel estrecho la cabecera se adapta sin retrato decorativo.

Después de condiciones/atributos/salvaciones/habilidades aparecen tres pasivas
como datos, sin estilo de botón; recursos de clase en fila compacta con nombre,
usos y acción; y competencias/idiomas organizados en un desplegable. Se mantienen
los iconos elegidos, colores, tooltips mínimos y condiciones de 26 opciones.
Los resultados de tiradas dejan de producir un aviso automático al pie; la
activación directa y el registro manual de historial siguen disponibles.

Descansar abre una vista previa con selector corto/largo y personajes participantes
(por defecto el actual). Cada nombre muestra una lista de cambios antes → después
y elecciones pendientes. Recuperación arcana permite elegir cantidades de espacios
y muestra los espacios recuperados y el uso consumido. Abrir, editar la selección
o cancelar no cambia datos; aplicar usa el mismo plan local de ejemplo que produjo
la lista. La recuperación de dados de golpe/PG, espacios, rasgos y recursos está
simplificada: **no es el cálculo de reglas completo ni una integración de campaña**.
La curación de descanso corto con dados de golpe queda como elección pendiente;
el ejemplo no promete curación automática. Los datos de velocidad, competencias,
pasivas y algunos recursos siguen siendo ilustrativos.

Se inspeccionaron `applyCharacterResourceCommand` en `character-resources.ts`
y la acción `arcane-recovery` de `wizard-play.ts`: ya existen operaciones de
reglas. La futura vista previa real deberá proyectar sus mismos resultados sobre
copias, incluir cambios de equipo/rasgos/clase y comprobar revisiones al aplicar,
sin duplicar reglas en la UI. Ver el contrato pendiente en `UI_REDESIGN_PLAN.md`.
El usuario pidió continuar diseño primero y añadir validaciones después: no dar
por terminada la lógica de recuperación ni trasladar el plan simplificado a Nueva.

Validación: nueve pruebas existentes actualizadas pasaron; typecheck y 502 checks
locales de interacción pasaron. Comprobación específica de la vista previa sin
escrituras, cancelación, recuperación elegida, personajes seleccionados, aplicar
y deshacer con datos sintéticos. Sprite actualizado: 93 símbolos oficiales.
No se realizó revisión visual en navegador ni build. Siguiente paso: recargar
el HTML y revisar cabecera, densidad, recursos y listas de recuperación con el
usuario. Después inventariar casos reales y diseñar las validaciones compartidas
antes de conectar estas acciones a Nueva. Actual sigue siendo la interfaz de juego.

### Revisión anterior: botones más angostos y reparto uniforme de 26 condiciones

El catálogo de la maqueta tiene **26 opciones: 8 buenas y 18 malas**. Por pedido
del usuario se redujeron el relleno horizontal y la separación de botones de
condiciones, manteniendo iconos de 18 px. Con el panel habitual de 520 px, el
catálogo completo se distribuye en **13 columnas y 2 filas**, sin huecos finales,
con botones de aproximadamente 34 px de ancho y 36 px de alto.

Se conserva la lectura por columna, buenas primero, orden alfabético y colores.
El cálculo usa el ancho real de la sección para elegir columnas/filas y mantiene
el mismo ancho de botón en activas/disponibles. Las pantallas estrechas añaden
filas en vez de desbordar. Mínimo para mouse: 32 px de ancho; para puntero táctil:
44×44 px, con recálculo cuando cambia el tipo de puntero. Una selección reduce
la cantidad disponible, sin cambiar el ancho de las columnas ni el resumen
al abrir/cerrar.

Comprobaciones: nueve pruebas de la maqueta y 495 checks de interacción pasaron.
Comprobación adicional de cálculo en anchos 320/440/520 y mouse/táctil: conserva
26 iconos y respeta sus anchos mínimos. No se hizo inspección visual ni build.
Siguiente paso: recargar el mismo HTML y revisar el tamaño/densidad con el usuario;
ajustar aquí antes de llevar el patrón a la aplicación. Mantener las decisiones
de iconos, colores, tooltips mínimos y selección ya documentadas.

### Patrón vigente: condiciones juntas, buenas primero y lectura por columna

Se aplicó el nuevo pedido en el mismo HTML y componente de ficha, acompañantes
y combate. Se eliminó la separación central y los títulos de buenas/malas:
las condiciones forman una grilla continua como las habilidades. Primero van
las buenas verdes y después las malas rojas; dentro de cada tipo se conserva
el orden alfabético por nombre completo en español. Se llena de arriba hacia
abajo por columna y después hacia la derecha, con el mismo orden en el DOM y
el teclado. Reemplaza las dos mitades y su alineación izquierda/derecha de D-025.

El resumen de activas es un bloque separado **siempre visible debajo del título**,
también en grilla continua, con buenas primero y malas después. Abrir o cerrar solo oculta/muestra las
disponibles; no cambia iconos, orden, alineación ni resaltado del resumen.
Seleccionar una disponible la quita del selector y la añade resaltada al resumen.
Tocar una activa la desactiva y la devuelve a las disponibles. Este gesto sustituye
la consulta sin modificación del resumen anterior. Tooltip: solo nombre;
hover/foco nunca activan condiciones. En solo lectura se mantiene la consulta
por foco/tooltip, sin permitir quitar la activa.

Clasificación de presentación inicial (no nuevas reglas de juego): buenas =
Acelerar, Bendición, Concentración, Furia, Guía, Heroísmo, Invisible y Santuario;
las otras 18 del catálogo se muestran como malas, incluido Recargando. La
ubicación de estados contextuales como Concentración/Recargando es una decisión
provisional del ejemplo, revisable con el usuario. Nombres desconocidos activos
se conservan en malas con icono de ayuda hasta contar con una clasificación.

Cada icono conserva el color de su tipo; el resaltado seleccionado conserva borde y
relleno tenue, ahora del verde/rojo correspondiente. Contraste calculado contra
superficies claras/oscuras, incluidas las seleccionadas: mínimo 5,29:1. No se
afirma revisión visual. Se conservan deshacer/rehacer, expansión y estados propios
por entidad, así como los iconos elegidos de CA/salvaciones.

El cálculo compartido de grillas recalcula filas y columnas de habilidades y
condiciones al seleccionar, cambiar el ancho o redimensionar. Condiciones usa
trece columnas con dos filas en el ancho habitual, reduciendo columnas cuando
el espacio o el puntero táctil lo requieren, sin hueco entre categorías.
Las listas de activas/disponibles calculan sus filas independientemente; abrir
o cerrar no modifica el resumen y una lista vacía no reserva una fila en blanco.

Validación: nueve pruebas de la maqueta, 495 checks de interacción y typecheck
pasaron. Las pruebas comprueban una sola grilla sin separadores, buenas antes
de malas, flujo por columna y recálculo de filas al variar el ancho,
selección que cambia de lista, resaltado, resumen idéntico al abrir/cerrar,
eliminación desde el resumen, foco seguro y consulta bloqueada en solo lectura.
No se modificó la aplicación ni se hizo build. Siguiente paso: recargar el mismo
HTML y revisar lectura por columna, densidad y clasificación de efectos con el usuario.
Aplicar sus ajustes aquí antes de migrar el patrón mediante comandos compartidos.

### Revisión anterior: condiciones colapsables con selección por icono

Pedido del usuario aplicado al mismo HTML: una sección «Condiciones», cerrada
al inicio, muestra únicamente los iconos de las activas junto al control de
expansión. Si no hay activas, no añade iconos de relleno ni una lista de texto.
Al expandir muestra el catálogo de iconos; cada toque activa/desactiva una
condición sin cerrar la sección. El estado activo se distingue por relleno/borde
y `aria-pressed`. Los tooltips y nombres accesibles contienen solo el nombre.

Los iconos activos de la sección cerrada sirven para consultar el nombre,
sin quitar la condición accidentalmente: para cambiarla se expande el selector.
Abrir/cerrar no escribe datos. Se conserva la expansión de cada personaje,
acompañante o combatiente al actualizar la vista; las condiciones de distintas
entidades no se mezclan. El patrón reemplaza el diálogo de condiciones de la
ficha y el antiguo botón que alternaba una sola condición en extras/combate.

El catálogo ilustrativo usa las condiciones/efectos de Actual (listas de
`src/ui/browser-app.ts` y `src/ui/gm-app.ts`), más Agotamiento que ya existía
en la maqueta: 26 opciones con iconos locales. Las condiciones activas de nombre
desconocido se conservan, muestran un icono de ayuda y se pueden desactivar
al expandir; no se renombran ni se pierden. Esta es una propuesta de símbolos,
pendiente de revisión visual; no implementa reglas, niveles de agotamiento ni
consecuencias mecánicas. Cambios como Concentración al lanzar un conjuro también
se reflejan en el resumen. Solo lectura y miniatura sin asociación bloquean
las modificaciones pero permiten abrir la sección y consultar activas.

El sprite autónomo contiene ahora 92 símbolos oficiales. Validación: nueve
pruebas de la maqueta, los 495 checks de interacción previos, typecheck y
comprobación de espacios. Se verifica seleccionar varias sin cierre, solo iconos
activos al colapsar, tooltip mínimo, quitar/revertir, aislamiento de entidades,
Concentración desde conjuros y bloqueo de cambios en solo lectura/sin asociación.
No se inspeccionó visualmente en navegador ni se hizo build de la aplicación.

Siguiente paso: recargar el mismo HTML y revisar reconocimiento de estos iconos,
densidad del selector y lectura cerrada con varias condiciones. Mantener CA con
armadura, salvaciones con escudo/check, habilidades por columna y tiradas directas.
Corregir símbolos ambiguos en esta maqueta antes de llevar el componente a Nueva
mediante las operaciones compartidas de condiciones y sus pruebas.

### Elección vigente: iconos de CA y salvación

Elección confirmada y aplicada al mismo HTML: **CA = armadura (`shirt`)** y
**salvación = escudo con check (`shield-check`)**. Son los valores al abrir o
recargar, tanto en la ficha como en la CA del combate GM. El comparador queda
cerrado por defecto, disponible como referencia. Su restablecimiento vuelve
a esta elección aprobada, no al escudo compartido anterior.

Valores, colores, ayudas mínimas, tirada directa y distribución se conservan.
Se actualizaron las pruebas existentes para exigir los SVG elegidos: las siete
pruebas, 495 checks de interacción y `git diff --check` pasaron. No se
modificó la aplicación de TaleSpire; sigue siendo la maqueta autónoma.
Siguiente paso: revisar el conjunto de ficha y combate con estos iconos ya
elegidos y continuar los ajustes de diseño en este mismo archivo; no reabrir
la elección de iconos sin nuevo feedback del usuario.

### Referencia histórica: comparación de iconos

El usuario señaló que ambos usan el mismo escudo y pidió opciones. En el mismo
HTML se añadió un comparador abierto, encima de la ficha, con tres candidatos
para CA (escudo, prenda/armadura, muro/barrera) y tres para salvaciones (escudo
con check/resistencia, círculo con check/superación y dados/tirada). Cada opción
muestra el dibujo oficial y una limitación de su metáfora. Elegir una actualiza
inmediatamente los botones correspondientes de la maqueta, conservando valores,
tooltips, colores y tirada directa. «Volver a los iconos actuales» restituye
el escudo compartido que sirve como referencia inicial.

Propuesta del asistente, **todavía no elegida por el usuario**: CA con escudo y
salvación con círculo/check para separar sus siluetas. El check puede parecer
un resultado exitoso; los dados también representan otras tiradas; la prenda
se puede leer como ropa. Estos límites están visibles en la comparación.
Los cambios del comparador son pruebas de presentación y se reinician al
recargar; no registrar una selección de prueba como decisión final.

Se regeneró el sprite local: 70 símbolos oficiales, incluyendo los candidatos,
sin biblioteca ni red en tiempo de uso. Las siete pruebas existentes y 495
checks de interacción pasaron; una comprobación local recorrió los seis
candidatos, las referencias SVG, la selección accesible y el restablecimiento,
sin disparar tiradas. No se realizó una inspección visual en navegador.
La elección posterior del usuario y el resultado vigente están documentados
arriba; esta comparación no queda como decisión pendiente.

### Revisión anterior: salvaciones debajo de cada atributo y habilidades por columna

Pedido del usuario aplicado al mismo HTML autónomo: cada característica y su
salvación forman una pareja vertical, con el atributo arriba y el botón de
escudo debajo, compartiendo color. La pareja se mantiene unida al reacomodarse
en panel estrecho. Se retiraron las salvaciones del desplegable inferior,
que ahora contiene solo pasivas y competencias.

El tooltip de salvación solo indica su nombre («Salvación de Inteligencia»).
El clic tira directamente con su propio modificador. Los datos de ejemplo
incluyen bonificaciones de salvación separadas del modificador del atributo
(por ejemplo, Delerion: INT +3 y salvación de INT +7). No constituyen un motor
de progresión; al migrar a Nueva se usará la proyección compartida de estadísticas.

La grilla continua de habilidades se llena **de arriba hacia abajo por columna,
y después a la derecha**, conservando la secuencia por característica y nombre
completo. CSS usa flujo por columna, y se recalculan filas/columnas al renderizar,
variar ancho/etiquetas y recibir un cambio de tamaño del panel. El orden del DOM
y del teclado conserva la misma secuencia, sin reordenar botones visualmente
mediante índices CSS independientes.

Comprobaciones: siete pruebas de la maqueta, 495 checks locales de interacción
y `npm run typecheck` pasaron. Las nuevas regresiones comprueban parejas,
modificador propio y una tirada por clic de salvación, flujo por columna y
recálculo de filas con distintos anchos/etiquetas, conservando la secuencia.
No se hizo inspección visual ni build de la aplicación en esta revisión.

Siguiente paso: recargar el mismo HTML y revisar con el usuario la correspondencia
vertical atributo/salvación y la lectura por columnas a 320/440 px. Mantener
iconos, colores, tooltips mínimos y tirada directa; ajustar esta maqueta antes
de trasladar el patrón a Nueva con sus comandos y datos reales compartidos.

### Patrón vigente: grilla continua, icono/modificador y tirada inmediata

Nuevo pedido aplicado en el mismo `ui-redesign/compact-icon-sheet.html`:
las dieciocho habilidades están juntas en una sola grilla, sin títulos ni
contenedores por característica. Se conserva el orden FUE, DES, CON, INT, SAB,
CAR y el orden alfabético por nombre completo en español dentro de cada familia.
CON no añade un hueco ni un aviso a la grilla porque no tiene habilidades.

Por defecto, características y habilidades muestran únicamente **icono y
modificador**. Por el último ajuste pedido, el tooltip de habilidades contiene
solo el nombre completo («Historia»); el de características, nombre y puntaje
base («Fuerza · 10»). No repetir modificador, familia ni instrucciones de clic
en la ayuda. Conservan nombres accesibles que
describen la acción «Tirar». Se mantienen los colores de familia en iconos y
cifras. Los botones pasan a una fila compacta y se acomodan al ancho disponible;
los objetivos de interacción táctil mantienen al menos 44 px de alto.
En Ajustes se pueden comparar abreviaturas y nombres completos; la opción inicial
es «Solo iconos y modificadores».

El clic ejecuta directamente una **tirada local de ejemplo** d20 + modificador,
muestra resultado e incorpora una entrada al historial. Usa dados locales
aleatorios, con dos d20 si está activo el modo ventaja/desventaja. Se retiró
el detalle inferior de atributo/habilidad y el segundo botón para confirmar
la tirada. Hover/foco solo muestran la ayuda. No se conecta al DiceRoller de
TaleSpire ni ejecuta comandos de campaña: sigue siendo la maqueta, no Nueva.

Comprobaciones: cinco pruebas en `test/v2/ui-prototype.test.ts` y 495 checks
de interacción pasaron, además de `npm run typecheck`. La nueva regresión
comprueba que hover/foco no tiran, un clic genera un único d20, se suma el
modificador correcto y no se abre un panel secundario. La prueba de ayuda
verifica también el texto exacto mínimo de habilidad y característica. Se conserva el orden
de las dieciocho habilidades y los colores previamente calculados (mínimo
5,56:1 con las superficies y acento por defecto). Falta revisión visual local;
no se modificó la aplicación ni se necesitó build.

Siguiente paso: recargar el mismo HTML y revisar reconocimiento de los iconos,
tamaño a 320/440 px, ayudas y feedback de la tirada directa. Ajustar esta maqueta
con el usuario antes de llevar el patrón a Nueva. Cuando se implemente la
tirada real, reutilizar el controlador/DiceRoller compartido, probar exactamente
una ejecución por activación y mantener el piloto de consulta hasta esa entrega.

### Revisión local: abrir el mismo HTML directamente en el navegador

El usuario confirmó que está viendo `ui-redesign/compact-icon-sheet.html`.
Ese es el archivo correcto. Ahora es un **documento HTML autónomo**, con idioma,
codificación, viewport, estilos, iconos y ayudas propios. Se abre en Chrome/Edge
sin servidor, build, visor de conversación ni conexión a Internet. Mantener este
modo de revisión; no volver a entregar únicamente un fragmento que dependa del
visor, ni generar otro HTML para abrirlo fuera de la conversación.

Cómo revisar los próximos cambios:

1. Abrir ese archivo en el navegador. Si el editor muestra código, usar
   «Abrir con» Chrome/Edge desde el explorador de archivos.
2. Después de una modificación del asistente, recargar esa misma pestaña
   con Ctrl+R. Los cambios simulados de juego se reinician al recargar.
3. Elegir experiencia, estado y ancho en los controles superiores; dejar
   Iconos en «Visibles». Recorrer las pantallas y pasar el mouse o dar foco
   de teclado a las celdas para consultar sus ayudas.

Se corrigió la dependencia implícita de Lucide que causaba los huecos vacíos:
el archivo incorpora 93 símbolos SVG oficiales de `lucide-static@0.468.0`,
con licencia y procedencia, referenciados localmente mediante `use`. No requiere
`window.lucide` ni inicialización posterior al render. Las ayudas también son
locales: hover/foco, descripción accesible y cierre con Escape sin ejecutar acción.

Para añadir iconos en futuras revisiones, ejecutar
`node scripts/update-ui-prototype-icons.mjs <directorio-del-paquete-extraído>`
con el paquete oficial `lucide-static@0.468.0`. El generador actualiza solo el
sprite del HTML canónico, conserva atribución ISC/MIT y no modifica dependencias
de la aplicación. Fallar explícitamente si un icono solicitado no está incluido.

Comprobaciones de esta corrección: cuatro pruebas de regresión en
`test/v2/ui-prototype.test.ts`, sin Lucide/Tweak/openai y con red bloqueada,
verifican dibujos locales, navegación jugador/GM, ayudas por foco/hover/Escape
y controles de revisión. También pasaron los 495 checks anteriores de interacción,
`npm run typecheck` y `git diff --check`. No se necesitó build de la aplicación.
La prueba anterior comprobaba marcadores, no el dibujo SVG: no bastaba para
detectar este defecto.

Revisión visual actual pendiente: Computer Use detuvo el acceso a Chrome porque
no pudo determinar la URL actual con suficiente certeza para aplicar su política.
Se dejó de controlar el navegador. No se afirma inspección visual, medición de
desbordamientos ni validación real dentro de TaleSpire. El siguiente paso es
revisar la presentación local con el usuario y continuar densidad/iconografía.

### Pedido vigente: una única maqueta completa y evolutiva

El usuario pidió dejar de crear HTML distintos para cada revisión. La fuente
única es **`ui-redesign/compact-icon-sheet.html`**: ampliar y ajustar este mismo
archivo en las próximas interacciones. Los otros HTML quedan como antecedentes;
no son prototipos activos ni deben recibir nuevas variantes en paralelo.

La maqueta ahora reúne navegación de jugador, GM y acceso, con formularios y
operaciones locales de ejemplo. Incluye ficha, acciones, conjuros, equipo,
rasgos, progresión, notas, extras, biblioteca, comercio, combate, personajes,
contenido y herramientas. Arriba se pueden elegir ocho estados de revisión:
normal, carga, vacío, sin resultados, error, desconexión, conflicto y solo lectura.
Consultar la matriz de alcance en `UI_REDESIGN_ICONOGRAPHY.md`.

Las modificaciones de PG, monedas, objetos, notas y catálogos solo afectan
datos sintéticos en memoria. Deshacer/rehacer permite recorrer sus resultados.
No se conecta a TaleSpire, autenticación, dados, correo ni servicios remotos.
Los diálogos son paneles en el flujo del documento que sustituyen temporalmente
el contenido para revisar el recorrido; no son modales definitivos.

Validación de esta ampliación: sintaxis JavaScript válida y **495 comprobaciones
DOM/interacción** con happy-dom. Se recorrieron navegación, daño/PG temporales,
muerte/descanso, edición, borrador al navegar, espacios de conjuro, cargas,
transferencia, notas, compra, saqueo, creación guiada, asignación, catálogos,
herramientas, estados y ayudas accesibles. El entorno de prueba aporta
`structuredClone`, disponible en el navegador, que happy-dom no incluye.
Script local de QA: `.tmp/qa-single-prototype.cjs` (descartable, fuera de Git).
No se ejecutó build ni se modificó la aplicación en esta ampliación.
Esto no valida disposición visual, ausencia de desbordamientos, teclado completo
ni integración real con TaleSpire: quedan por revisar. Las ayudas e iconos del
HTML autónomo ya no dependen del host, según la corrección documentada arriba.

### Feedback vigente: comunicación compacta con iconos y abreviaturas

El usuario valora las fuentes y colores, y pide mayor eficiencia mediante
iconos/ilustraciones, abreviaturas y tooltips. Propone PG con corazón y CA con
escudo. No seleccionó inequívocamente una de las variantes anteriores.

Leer [lenguaje visual y vocabulario candidato](UI_REDESIGN_ICONOGRAPHY.md).
La ficha de la maqueta única compara abreviaturas con nombres completos desde
Ajustes: seis atributos, dieciocho habilidades, PG y CA. Incluye iconos, ayudas
locales de hover/foco y detalle al activar una celda. Las tiradas son
resultados ilustrativos explícitos, sin dados ni efectos de juego reales.
Los códigos ambiguos (Per/Psp/Prs, INT/Intm/Intp) siguen propuestos para revisión.

Esta ronda solo actualiza ejemplos y documentación. Antes de trasladar nuevos
estilos y tooltips a Nueva, revisar este vocabulario con el usuario conforme
a su pedido de ver propuestas antes de cambiar la aplicación.

### Pedido vigente: revisar dirección visual antes de aplicarla

El usuario aportó capturas del piloto ya formateado, pidió lineamientos y
ejemplos y aclaró que la paleta verde se puede reemplazar. Esta iteración solo
añade documentación y ejemplos; no modifica la aplicación ni el build.

Leer [lineamientos y alternativas](UI_REDESIGN_VISUAL_DIRECTION.md). Se prepararon
Mesa táctica, Atlas y Cuaderno en `ui-redesign/visual-directions.html`, con
combate y ficha comparables. Mesa táctica es una recomendación del asistente;
ninguna dirección o paleta está elegida por el usuario todavía.

Las capturas nuevas confirman que los estilos corregidos se ven en TaleSpire.
No permiten medir el viewport CSS ni confirman el regreso a Actual o dos
clientes reales. La implementación visual siguiente debe esperar la revisión
de estos ejemplos solicitada por el usuario.

### Iteración anterior: estilos de producción y primera jerarquía GM

El usuario confirmó que el selector funciona y aportó una captura de Nueva en
TaleSpire: botones con apariencia nativa, títulos desproporcionados y todos los
encuentros apilados. Esta evidencia confirma la entrada a Nueva, pero no valida
todavía el regreso completo ni la convivencia real entre dos clientes.

Se encontró un defecto reproducible en el build minificado: el selector de
imports condicionales acababa en un único preload con los assets CSS de Actual,
también al elegir Nueva. Un build sin minificación no reproduce el defecto.
Separarlo con `if/return` tampoco basta, porque el minificador vuelve a unirlo.

Corrección: `interface-views.ts` utiliza un registro de funciones `classic` y
`next`, cada una con su propio import. El artefacto minificado final contiene
dos preloads con sus CSS correspondientes. **Conservar este registro; no
reemplazarlo por imports dentro de una expresión condicional o if/return.**

La prueba `test/v2/interface-build.test.ts` construye la aplicación real en
memoria con la minificación de producción activa y examina las dependencias
CSS emitidas. Detecta el problema que las pruebas de imports simulados no
cubrían. Está incluida en las comprobaciones V2 predeterminadas. Usa el parser
que ya exporta Vite; no añade dependencias de paquetes.

Cambios de consulta GM:

- Selección local de un único encuentro guardado cuando hay varios.
- La selección se conserva al recibir actualizaciones y cambia a uno disponible
  si el seleccionado desaparece. Elegir encuentro no modifica la campaña.
- Filas con identidad separada de PG/CA, PG temporales y rótulo de turno guardado.
- Filas adaptadas a panel estrecho y aviso de consulta más breve.
- Tipografía de títulos y del selector explícita para evitar herencia accidental.

Validación de esta iteración: **21 pruebas en cinco archivos** pasaron, incluidas
la regresión sobre el build minificado y la selección de encuentro sin escritura.
También pasaron `npm run typecheck`,
`npm run build:v2 -- --emptyOutDir=false` y `git diff --check`.
No se repitió toda la suite de reglas; su última ejecución completa figura abajo
como referencia histórica. En ese momento faltaba confirmar el resultado en
TaleSpire. Las capturas del pedido actual muestran que el formato ya se aplica;
su revisión estética y la elección de dirección siguen pendientes.

Comando de las pruebas de esta iteración:

```powershell
npx vitest run test/v2/interface-build.test.ts test/v2/interface-shell.test.ts test/v2/interface-startup.test.ts test/v2/interface-views.test.ts test/v2/next-interface.test.ts --maxWorkers=2 --testTimeout=20000
```

### Base de convivencia

Primera entrega implementada: selección local, carga separada de interfaces,
recuperación y piloto de consulta con datos de campaña. Actual sigue por defecto.
No se cambió el esquema de datos ni se migraron campañas.

La elección se aplica en el siguiente arranque/recarga. Cambiar el selector no
cierra editores, no guarda borradores, no desmonta la vista y no recarga la
sesión. El usuario guarda y termina sus operaciones antes de usar el control
Recargar de TaleSpire. Ocultar y mostrar un panel que sigue ejecutándose no
aplica la elección. Esto sustituye, en la primera entrega, al cambio inmediato
con resolución automática de operaciones que se había propuesto inicialmente.

En Nueva, «Volver a la interfaz actual» fuerza el arranque clásico. Es inmediato
porque el piloto no ofrece edición ni operaciones de juego. El mismo acceso
de recuperación queda disponible si falla la carga inicial de una vista.

## Qué está implementado y dónde

| Responsabilidad | Código |
| --- | --- |
| Elegir versión una vez al arrancar y preparar los servicios existentes | `src/main.ts` |
| Preferencia local `interface-version` con valores `classic`/`next`, valor inválido → Actual, override de recuperación `?ui=classic` | `src/ui/interface-preference.ts` |
| Control Interfaz independiente del contenido de la aplicación, persistencia comprobada y recuperación incluso sin almacenamiento | `src/ui/interface-shell.ts` y `.css` |
| Contrato de vistas y carga diferida de una única presentación | `src/ui/interface-views.ts` |
| Construcción de las vistas existentes con su CSS | `src/ui/classic-views.ts` |
| Piloto sin dependencias de escritura, navegación, lectura y actualización de snapshots | `src/ui/next/next-app.ts` |
| Adaptación de servicios existentes al piloto y consultas de estadísticas del GM | `src/ui/next/next-views.ts` |
| Estilos específicos del piloto con tokens compartidos | `src/ui/next/next.css` |
| Ficha compacta real de consulta, iconos oficiales y tooltip local | `src/ui/next/next-sheet.ts`, `next-icons.ts`, `next-tooltips.ts` |
| Proyección de fuentes numéricas sin cambiar el cálculo autoritativo | `projectCharacterStatisticOrigins` en `src/domain/character/character-projection.ts` |

No se modificaron `BrowserApp`, `GmApp`, las reglas de juego, las operaciones
de persistencia ni los contratos de sincronización. El GM en Nueva no ejecuta
el sembrado de contenido ni el arranque de `GmApp` que sincroniza combate.

El piloto permite consultar acciones/conjuros registrados, características,
habilidades, rasgos, inventario y notas del personaje. En GM consulta encuentros
guardados y personajes. Catálogos y herramientas muestran que siguen en Actual.
Conserva la proyección de objetos sin identificar y oculta sus acciones/conjuros
vinculados. No es todavía el diseño final ni una ficha con cobertura completa.

La consulta de combate del piloto GM no controla ni sigue directamente la cola
nativa de TaleSpire; muestra el estado guardado y lo indica en pantalla.

## Cómo probar la entrega

1. Recargar el symbiote construido. Arriba aparece «Interfaz: Actual».
2. Abrir ese control y elegir «Nueva · en pruebas».
3. Guardar el trabajo actual, resolver las operaciones en curso y usar Recargar
   en TaleSpire. La elección solo cambia el cliente/perfil local.
4. Jugador: se abre Ficha. GM: entrar en Personajes. Consultar iconos y tooltips,
   abrir/cerrar condiciones, cambiar personaje y revisar recursos con datos reales.
   En la entrega actual también se pueden probar PX, inspiración, modos d20,
   pruebas de Ficha y salvaciones/curación con 0 PG. Otras acciones siguen en Actual.
5. Usar «Volver a la interfaz actual». Se conservan los datos de campaña.
6. Si Nueva no arranca, usar el control de recuperación independiente. Como
   alternativa técnica, `?ui=classic` fuerza Actual sin depender del almacenamiento.

## Validación de la primera entrega (referencia histórica)

Pruebas nuevas:

- `test/v2/interface-shell.test.ts`: preferencia, valor inválido, aislamiento de
  cliente, borrador intacto al elegir, error de almacenamiento y recuperación.
- `test/v2/interface-views.test.ts`: solo se importa la presentación elegida.
- `test/v2/interface-startup.test.ts`: default clásico, override de recuperación,
  arranque único, GM de consulta sin sembrado y fallo de módulo recuperable.
- `test/v2/next-interface.test.ts`: no escritura al navegar, objetos sin
  identificar, recepción de cambios, carreras de carga, limpieza de suscripciones,
  almacenamiento local de desarrollo y proveedor de estadísticas para el GM.

Resultados completados:

- `npm run typecheck`: pasó.
- Pruebas nuevas de convivencia y piloto: **19/19** pasaron.
- `npm run test:v2 -- --maxWorkers=2 --testTimeout=20000`: **167 archivos,
  1453 pruebas**, todas pasaron (420,52 segundos).
- `npm run build:v2 -- --emptyOutDir=false`: pasó. `dist-v2/v2.html` apunta al
  build nuevo; los assets anteriores se conservan por la opción solicitada.
  Se generan chunks JS y CSS separados para Actual y Nueva. El build informa
  un aviso de tamaño de chunks; no se modificó el límite para ocultarlo.
- `git diff --check`: sin errores de espacios.

La ejecución completa con concurrencia predeterminada se interrumpió tras
fallos por límites de tiempo en pruebas de tutoriales. La repetición completa
con dos workers y timeout de 20 segundos pasó; no se cambió la configuración
permanente de Vitest ni se modificaron esas pruebas del generador.

Revisión visual pendiente: no se pudo capturar el navegador de prueba. El host
de Browser Use no está disponible; Chrome nativo permanece minimizado y el
control del equipo no pudo obtener su estado tras reintentar. El lanzamiento
headless por consola fue rechazado por revisión automática (`blocked by policy`).
No afirmar que el panel fue revisado visualmente ni que se probó con dos clientes
reales de TaleSpire. La revisión de esos escenarios todavía es necesaria.

La página `.tmp/ui-redesign-preview.html` es una fixture local descartable con
datos ficticios para la revisión visual; está fuera del build y de Git.

## Siguiente tarea concreta

Verificar Combate GM integrado del 2026-11-29:

1. Elegir Nueva explícitamente para GM y abrir Combate. Revisar a 320/440/640 px,
   temas claro/oscuro y puntero táctil, con nombres largos, temporales, varios
   estados, lanzadores y miniaturas sin asociar. Tradicional sigue predeterminada.
2. Desde TaleSpire agregar/quitar participantes y cambiar turno/orden; comprobar
   ronda, posición y recomendaciones. Consultar, desplegar y tirar iniciativa
   desde las tarjetas no deben modificar el orden nativo.
3. Aplicar PG/temporales/condiciones a criaturas y mascotas; actualizar un
   personaje desde su ficha y comprobar la lectura GM. Asociar y cambiar una
   criatura/personaje sin crear duplicados ni reasignar otra identidad.
4. Probar pruebas, salvaciones, acciones, reacciones y magia con modo/publicación
   y niveles superiores. Comprobar nombre del actor, CD, colores y reglas completas.
   Dejar iniciativa pendiente, navegar, resolver/retirar, y limpiar antes de un
   resultado tardío para verificar la época original.
5. Escribir nombres/iniciativas sin guardar, cambiar cola desde otro cliente y
   navegar a Personajes/Contenido. Conservar los campos; guardar o descartar
   explícitamente antes de aplicar interfaz. Quitar al actor con un borrador y
   comprobar el aviso y descarte local. Revisar foco y pestañas con teclado.
6. Abrir Contenido/Herramientas y volver a Combate: una sola suscripción/polling
   GM, con borradores de editor conservados. Cerrar durante una carga pendiente
   y comprobar limpieza. Continuar luego la revisión de Personajes del GM y los
   controles de contenido con los mismos criterios.

Verificar la interfaz de comerciantes del 2026-11-29:

1. Abrir Nueva → Más o Equipo → Comerciantes, también desde Personajes del GM.
   Revisar tiendas sin NPC, sin stock y con nombres/reglas largos a 320/440/640 px,
   ambos temas. Comprobar menús, foco de revisión y tooltips sin recortes.
2. Seleccionar compras y ventas, filtrar, reordenar prioridades y cambiar de lista.
   Cerrar/reabrir el panel; reiniciar el symbiote para comprobar preferencias.
   Confirmar valor base, comisión sobre la diferencia, saldos y peso previstos.
3. Modificar stock, precios o fondos desde otro cliente y revisar la validación
   antes de confirmar. Forzar un fallo de guardado y verificar carrito conservado.
   Comprobar una sola transacción al pulsar varias veces y privacidad de objetos.
4. Revisar negociación, intimidación, hurto, asalto, implantación y saqueo según
   permisos/estado del NPC. Preparar dificultad, usar modos temporales/fijados e
   inspiración; dejar un dado pendiente, resolverlo o retirarlo. Aplicar interfaz
   debe esperar el dado y exigir completar/cancelar preparaciones o vaciar carrito.
5. Retomar la administración del GM dentro de Contenido → Comerciantes sin perder
   borradores, NPC asociado, inventario ni opciones existentes. Continuar además
   las verificaciones pendientes de mascotas y de los demás flujos migrados.

Verificar la ficha compacta y la entrega de mascotas del 2026-11-28:

1. Recargar el symbiote y crear una mascota desde un animal y otra desde un
   monstruo del bestiario. Darles nombres propios, editar CA/PG/atributos y
   comprobar que el catálogo original no cambia. Revisar Nueva → Más → Mascotas
   y Tradicional → Mascotas, con ambos temas y anchos de 320/440/640 px.
   Revisar la franja PG/CA/INIC/VEL, selector, tooltips, navegación por teclado
   y pestañas. Abrir PG, aplicar daño y confirmar que cantidad/despliegue se
   conservan al actualizar desde el GM; comprobar que los menús no se recorten.
2. Añadir rasgos, acciones y reacciones; guardar, navegar, cambiar de personaje
   y recargar. Revisar las copias antiguas del bestiario, criaturas con conjuros,
   salvaciones propias y defensas. Verificar borrador inválido, actualización
   desde otro cliente y recarga explícita sin pérdida de texto.
3. Integrar una mascota al combate y verificar con el GM que se resuelve como
   criatura propia, sin duplicados. Aplicar PG/temporales/condiciones desde
   ambos clientes, cambiar el turno y comprobar datos al salir/reentrar.
4. Vincular una miniatura nueva y otra que ya esté en iniciativa sin asociación.
   Conservar una sola entrada, su orden y su identidad. Cambiar de tablero o
   retirar/reincorporar la cola nativa; comprobar que se recupera la mascota
   correcta sin restablecer PG. Probar que no se apropia de otra ficha.
5. Tirar ataque, daño, salvación, prueba e iniciativa con modos temporales y
   fijados. Tirar daño antes de la prueba no debe gastar el modo d20. Dejar un
   dado nativo pendiente, cambiar de vista y resolverlo; comprobar combatiente
   y época originales. Probar fallo de guardado/reintento sin volver a tirar.
   Aplicar interfaz debe esperar el resultado o retirada del dado.
6. Probar dueño inconsciente con mascota viva, mascota a 0 PG y curación.
   Desvincular y retirar del combate antes de eliminarla. Retomar además las
   revisiones pendientes de rasgos, progresión, iniciativa, notas y descansos
   con dos clientes reales.

Conservar Tradicional por defecto para GM y Nueva para jugadores, salvo elección
local explícita por rol. Continuar el diseño en el
único HTML canónico, con operaciones sintéticas. No editar `.localstorage/`
ni Toolset. La recuperación de resoluciones pendientes tras recarga forzada no
está implementada; el cierre controlado exige terminarlas antes.

## Decisiones que siguen abiertas

- Distribución definitiva, dimensiones reales y dirección visual.
- Tecnología final de componentes: esta base usa TypeScript/DOM existentes;
  no se incorporó ni se eligió un framework nuevo.
- Cobertura de acciones y orden final de migración de jugador/GM.
- Continuidad de historiales de sesión y deshacer al recargar.

Al terminar la próxima iteración, actualizar este estado con los cambios,
comprobaciones, límites y una nueva tarea concreta con pasos de implementación.
