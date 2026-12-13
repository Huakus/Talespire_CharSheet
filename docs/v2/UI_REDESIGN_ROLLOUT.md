# Convivencia y transición entre interfaces

Entrega 1.0.49 · 2026-12-13: paquete mod.io local con ambas interfaces y sólo
los recursos del manifiesto actual. Cambios desde 1.0.48 en notas inglesas;
preferencias explícitas, borradores y operaciones pendientes conservan sus
guardas. Integridad, pruebas y próxima revisión real en continuidad.

Política vigente · 2026-12-13: Nueva por defecto para GM y jugadores, por pedido
explícito del usuario. Una elección local existente sigue prevaleciendo; cada
rol conserva su preferencia. «Predeterminada» restaura Nueva para ambos roles.
Aplicar ahora conserva guardas de borradores/dados y la recuperación Tradicional
sigue disponible. Las políticas anteriores quedan como antecedentes históricos.

GM / selección y combate · 2026-12-13: se alinea la maqueta con la ficha directa
por combo y se oculta la identidad del personaje fuera de sus secciones.
Asociación, editar criatura y abrir ficha quedan accesibles al expandir el
participante, con un solo detalle abierto. Condiciones del personaje de consulta
y Defensas retiradas del combate. Los comandos de criatura, borradores, dados,
orden y turno se conservan. Avisos anteriores se limpian al navegar sin quitar
el historial. Validación y siguiente revisión en el documento de continuidad.

GM / simplificación y tarjetas · 2026-12-13: menú principal sobre el selector
de personaje y eliminación de Más general. Checklist, Tablas, Viaje y salto,
generador de PNJ, Referencias y Google Docs se retiran de ambas interfaces con
sus subsistemas exclusivos. Los formatos históricos siguen siendo legibles,
sin migración ni eliminación de registros. Contenido, Monstruos y Combate usan
la presentación compacta compartida con el jugador. Se mantienen Más del
personaje, comandos, borradores, dados y preferencias de interfaz por rol.
Pasaron 331 pruebas, TypeScript y build; revisión visual en TaleSpire pendiente.
Próxima adaptación: Notas compartidas/privadas y Campaña/Biblioteca.

GM / Contenido · 2026-12-13: Conjuros, Objetos y Comerciantes se integran
en la página de Nueva con buscador, criterios compartidos, cantidades cruzadas,
reglas desplegables y editores completos. Se reutilizan `GmApp` y `GmToolsPanel`
sin duplicar comandos; filtros locales mantienen buscador y preparación
conectados. Borradores y dados siguen protegidos; Tradicional conserva su vista.
Prototipo canónico actualizado. Comprobaciones en continuidad; siguiente bloque:
Notas compartidas/privadas del GM, seguido de Campaña/Biblioteca.

Entrega 1.0.48 · 2026-12-13: build y paquete mod.io consolidados con los
cambios de rendimiento, filtros, aprendizaje, historial, secciones y GM.
Changelog de release y descripción del commit en inglés actualizados.
Validación, artefacto y siguiente comprobación real en continuidad.

Menú de secciones del personaje · 2026-12-13: Más despliega botones
hacia abajo dentro de la misma navegación; elegir uno colapsa la lista y abre
su contenido en el espacio principal. Rasgos, Progresión y Mascotas usan sus
vistas propias; Notas del personaje, Extras, Comerciantes, Editar ficha y
Campaña montan los comandos compartidos sin el contenedor de operación.
Las secciones se cargan a demanda y conservan borradores y carritos al navegar.
Aplica al menú del jugador y al submenú del personaje del GM. El prototipo
canónico refleja el despliegue. Ver validación y siguiente tarea en continuidad.

Fecha: 2026-11-03.
Estado: primera implementación autorizada y realizada el 2026-11-03. Selector
local y Nueva con paneles operativos disponibles; validación real en TaleSpire pendiente.
Leer [continuidad y siguiente tarea](UI_REDESIGN_PROGRESS.md) al retomar.

Comerciantes · 2026-12-12: se retiraron en ambas interfaces las cinco acciones
sociales/delictivas automáticas y sus subsistemas. Comprar, vender, intercambio
combinado y botín mantienen los comandos compartidos; «Recoger objetos» queda
directamente accesible cuando corresponde. La configuración GM y el prototipo
se simplificaron. Campos históricos se aceptan únicamente para compatibilidad,
sin migración ni escritura de campañas durante el desarrollo. Revalidación de
persistencia, permisos, identificación y transacciones descrita en continuidad.

Escritura en buscadores · 2026-12-12: el usuario confirma la mejora de velocidad.
Se corrigen pérdidas de foco al terminar guardados y actualizar catálogos, y se
conservan los campos al filtrar con editores abiertos. Los editores de tarjetas
filtradas conservan el borrador. Pasaron 148 pruebas y dos regresiones posteriores,
TypeScript y build. Validar escritura en el juego después de recargar; no hay
cambios en almacenamiento ni operaciones de campaña.

Interacción y guardado · 2026-12-12: Nueva incorpora recuentos cruzados
`disponibles (total)` y Deshacer/Rehacer por personaje para cambios guardados de
esta sesión. Los editores se integran en la ficha y pueden minimizarse durante
una operación; navegación, consulta de otros personajes y filtros permanecen
disponibles sin perder borradores. Las escrituras conflictivas siguen protegidas.
Las respuestas confirmadas se adoptan sin otra lectura de campaña y se rechazan
versiones antiguas. No hay migración de datos ni cambios al backend. Pasaron 219
pruebas y TypeScript; comprobar latencia y presentación después de recargar.

Guardado de filtros · 2026-12-12: se retiró el espejo al blob global nativo de
TaleSpire tras el bloqueo observado después del clic. Las listas conservan sus
claves y respaldo local de WebView, sin lectura nativa al arrancar ni escritura
nativa al guardar preferencias. No se modifica la campaña ni el antiguo blob.
Pasaron 146 pruebas, TypeScript y build; falta confirmar el resultado en el juego.

Filtros del personaje · 2026-12-12: Conjuros, Equipo y Acciones actualizan sólo
su región y guardan preferencias después del clic, con flush al cerrar/cambiar
interfaz. Los editores específicos cargan el controlador general bajo demanda;
se retiran fuentes/iconos nativos no consumidos. Se conservan comandos, datos,
borradores, dados y preferencias por rol. Pasaron 251 pruebas, TypeScript y
build; el reporte real de seis segundos aún requiere medición en TaleSpire.
El diagnóstico local por fases y el siguiente paso están en continuidad.

Rendimiento · 2026-12-12: búsqueda y filtros de Nueva conservan nodos de tarjetas,
con invalidación ante operaciones y actualizaciones. El decodificador local
reutiliza sólo textos idénticos ya validados y entrega copias independientes.
El catálogo oficial de conjuros se genera antes de build/dev; se comprueba paridad
de reglas y alias. El equipo del creador se vincula por entrada solicitada.
Se mantienen comandos, borradores, dados y elecciones de interfaz por rol.
La comparación sintética y los pasos de medición en TaleSpire están en
[continuidad](UI_REDESIGN_PROGRESS.md); la latencia real sigue pendiente.

Aprendizaje y filtros · 2026-12-12: Nueva ofrece Conjuros → Aprender conjuros.
El mago utiliza copia al libro mediante el comando de clase compartido; conserva
costes, restricciones y preparación. El catálogo de aprendizaje abre directamente.
Los filtros calculan sólo lo necesario y reutilizan tarjetas de Acciones/Conjuros/
Equipo durante cambios locales de criterios; cualquier actualización de juego
invalida esa reutilización. Se mantienen preferencias, comandos y predeterminadas
por rol. El prototipo único incluye copia sintética. Validaciones y revisión de
latencia/uso real pendientes en [continuidad](UI_REDESIGN_PROGRESS.md).

Monstruos / componentes del jugador · 2026-11-29: la sección independiente de
Nueva usa ahora criterios con selección múltiple, direcciones y prioridades
reordenables, con las tarjetas y los estilos compartidos de Conjuros/Objetos.
Guarda configuración por campaña mediante `listPreferences` y migra la anterior.
La ficha se abre desde el nombre y construye sólo su pestaña visible; los menús
de filtro cerrados no generan sus opciones. Conserva los comandos, borradores,
dados y predeterminadas por rol existentes. Prototipo único actualizado; pasaron
203 pruebas en 11 archivos, TypeScript y build. Queda la revisión visual/táctil
y de dos clientes reales indicada en continuidad.

Monstruos GM · 2026-11-29: Nueva ofrece una sección principal independiente,
montada directamente con el mismo controlador de Combate. Contenido de Nueva
conserva Conjuros/Equipo/Comerciantes. El catálogo y editor de monstruos usan
presentación compacta y paleta Nueva con comandos compartidos; filtros/orden
se guardan localmente. Borradores y dados pendientes protegen aplicar interfaz.
Tradicional y la elección por rol se conservan. El prototipo offline incorpora
la sección. Pasaron 198 pruebas en 9 archivos, TypeScript y build; pendiente
revisión visual y de dos clientes reales con los pasos de continuidad.

Colores GM · 2026-11-29: el combate aislado hereda fondos, texto, bordes y
acentos de Nueva en ambos temas. No copia el estilo inline de Tradicional ni
redefine una paleta independiente. Pasaron 15 pruebas focalizadas, TypeScript y
build; sigue pendiente revisar ambos temas dentro de TaleSpire.

Combate GM en Nueva · 2026-11-29: reemplaza la consulta con apertura de otro
panel por el mismo controlador operativo montado en Combate. El presentador
opcional organiza tarjetas, iconos, PG, iniciativa y pestañas sin alterar la
cola nativa. La instancia GM se reutiliza en contenido/herramientas y conserva
suscripciones, borradores y dados; aplicar interfaz espera resolución o guardado/
descarte explícito de campos. Tradicional y sus predeterminadas por rol siguen
vigentes. El prototipo offline fue actualizado. Pasaron **249 pruebas en 14
archivos**, TypeScript y build; visual y dos clientes reales siguen pendientes
por falta de navegador. La presentación GM se carga bajo demanda.
Detalle en [continuidad](UI_REDESIGN_PROGRESS.md).

Comerciantes en Nueva · 2026-11-29: el acceso desde Más/Equipo abre una vista
enfocada en comercio, sin controles generales de ficha. La presentación compacta
reutiliza tarjetas públicas y contratos de comandos de `BrowserApp`, con filtros
locales, carrito combinado, revisión de saldos/comisión y otras interacciones
desplegables. Tradicional conserva su presentación; comparte la protección de
envíos repetidos y dados nativos correlacionados. Cerrar el panel conserva su
selección; aplicar interfaz espera preparaciones, carrito y operaciones pendientes.
Pasaron 227 pruebas en diez archivos y TypeScript; build con salida retenida.
El prototipo sigue offline y sintético. El host de navegador no está disponible:
revisión visual y dos clientes reales pendientes. La administración GM conserva
su editor; próximos pasos en [continuidad](UI_REDESIGN_PROGRESS.md).

Ficha compacta de mascota · 2026-11-28: el panel compartido presenta selector,
valores vitales juntos, iconos/modificadores y pestañas de ficha, acciones,
rasgos y magia. PG, condiciones y gestión usan desplegables; las reglas completas
permanecen accesibles. Se mantienen los comandos, borradores y protección de
dados pendientes, la elección local y las predeterminadas por rol. El prototipo
offline refleja esta estructura. Pasaron 173 pruebas en siete archivos,
TypeScript y build. El host del navegador está indisponible: no se comprobó
visualmente ni con dos clientes TaleSpire. Revisar anchos, temas, tooltips y
desplegables siguiendo [continuidad](UI_REDESIGN_PROGRESS.md).

Mascotas · 2026-11-28: disponible desde Más en Nueva y como pestaña de
Tradicional, con el mismo panel y comandos. Las copias pertenecen al personaje;
la edición no altera el bestiario. Se integran como criaturas en el combate
activo y conservan PG/condiciones, iniciativa correlacionada y asociación con
miniatura. Cambiar de interfaz conserva borradores y espera resultados nativos.
Se mantiene la política de predeterminadas por rol y la elección local. El
prototipo es sintético. Build y TypeScript pasaron; se verificaron 1730 casos,
con repetición aislada correcta de la prueba de Explorador limitada por tiempo
en paralelo. Comprobaciones y prueba real pendiente constan en
[continuidad](UI_REDESIGN_PROGRESS.md).

Rasgos, recursos y progresión · 2026-11-28: páginas nativas desde Más o
Personajes del GM; el resumen incorpora un desplegable de rasgos con preferencia
local por personaje. El editor propio guarda grupos, reglas personales,
contadores y efectos mediante comandos compartidos, conservando los borradores
inválidos o en conflicto. Las operaciones de clase mantienen su contexto.
Progresión es de consulta, carga bajo demanda y conserva el asistente de subida
de nivel. Actual y los valores por rol se mantienen; el prototipo sigue siendo
sintético y offline. Pasaron TypeScript, 250 pruebas en 13 archivos y el build;
los límites de la revisión visual y la prueba real pendiente se registran en
[continuidad](UI_REDESIGN_PROGRESS.md).

Iniciativa directa · 2026-11-28: el botón INIC de Nueva usa el comando compartido
con Tradicional y sus controles de ventaja/desventaja, bloqueo e inspiración.
La sección separada y el envío manual se retiraron. La resolución nativa conserva
personaje, combate y época; Aplicar ahora comprueba también los controladores
ocultos de tiradas directas y espera sus escrituras antes de recargar. TypeScript
y 225 pruebas en 12 archivos pasaron, al igual que el build. El prototipo sigue
siendo sintético y offline, con regresión del botón. Los límites y revisión real pendiente se registran
en [continuidad](UI_REDESIGN_PROGRESS.md). Se mantienen los valores por rol y
la elección local explícita.

Política anterior · 2026-11-27: Tradicional (Actual) para GM y Nueva para jugadores
por defecto, con rol resuelto antes de cargar la vista. Una elección explícita
local prevalece; las preferencias se separan por rol y «Predeterminada» restaura
el valor del rol, incluso si había una elección antigua. El control superior
permite cambiar durante la sesión: «Aplicar ahora» espera guardados/preferencias,
comprueba borradores y resoluciones pendientes y sólo entonces recarga. La
recuperación tras fallo de arranque sigue disponible. Pasaron 126 pruebas en
cinco archivos, nueve de notas y TypeScript. Ver
[continuidad](UI_REDESIGN_PROGRESS.md) para los próximos pasos. Los apartados que
describen Actual por defecto global o elección sólo tras recarga manual son
antecedentes históricos.

Notas de campaña · 2026-11-27: sección compartida para jugadores y GM con
creación/edición remota, sin depender de un personaje. Disponible en Actual,
Nueva y control GM; las notas personales y privadas se conservan. La migración
de `campaign_player_notes` está aplicada, con RLS por membresía y revisiones que
evitan sobrescribir una edición concurrente desde la interfaz. Realtime y
actualización manual; en modo local se informa la necesidad de conexión. Pasaron
186 pruebas en ocho archivos, TypeScript, build y verificación SQL con rollback.
El prototipo es sintético. Pendiente revisión visual y dos clientes reales;
pasos en [continuidad](UI_REDESIGN_PROGRESS.md). Actual sigue por defecto.

Inventario y pociones · 2026-11-26: Nueva permite equipar y sintonizar también
desde su editor propio; conserva los comandos, requisitos y límite de tres
objetos. Las pociones muestran «Beber» y «Dar a…» con el receptor plegado hasta
abrirlo. Beber fija al portador y dar exige elegir destinatario, conservando
consumo y curación atómicos. Actual y la preferencia local se mantienen. El
prototipo canónico incorpora ambos recorridos sintéticos; comprobaciones y
siguiente revisión en [continuidad](UI_REDESIGN_PROGRESS.md).

Descansos · 2026-11-26: Nueva usa un panel propio de preparación. Elegir corto
o largo sólo muestra sus efectos; «Completar» aplica el comando compartido.
El corto integra tiradas opcionales de Dados de Golpe y guarda su curación y
recuperación en una única revisión; el largo no ofrece tiradas. Se conservan
resultados ante fallos y se evita aplicar una preparación sobre una ficha
modificada. Actual sigue por defecto y conserva sus controles. El prototipo
canónico usa resultados sintéticos. Validación: 226 pruebas en 12 archivos,
TypeScript y build correctos; quedan revisión visual y tiradas nativas con dos
clientes. Ver la nueva entrada de continuidad para límites y pasos concretos.

Objetos y editor propio · 2026-11-23: Nueva incorpora operaciones directas según
la capacidad, con cantidad, cargas y usos separados. Las tiradas esperan sus
resultados antes de aplicar el coste y conservan los comandos atómicos de
curación/consumibles. Armas y conjuros de objetos reutilizan sus ejecuciones;
las capacidades de objetos en Acciones comparten el controlador y los filtros.
Última carga, recuperación, vuelo, estudio, almacenados y efectos conservan las
reglas existentes. El editor propio gestiona datos personales y transferencias;
las referencias son de consulta y las definiciones propias tienen un acceso
explícito. Protege borradores y estados pendientes. Las transferencias desactivan
estados del destinatario sin rellenar recursos y rechazan dividir contadores.
Los nombres sin identificar dejan visibles floor(letras / 10) letras iniciales;
la proyección oculta los demás datos y conserva intacto el nombre guardado.
El prototipo canónico refleja los recorridos sólo con datos sintéticos. Ver
progreso para las comprobaciones de 218, 126 y 63 pruebas (solapadas), el build
y los límites visuales. Falta revisar TaleSpire y dos clientes reales. Actual
sigue por defecto y la elección permanece local; no se modificaron campañas.

Acciones por resultados y editor propio · 2026-11-23: Nueva empieza en Ataque,
Daño o Usar según corresponda. Recibir el resultado del ataque habilita daño o
la cruz de fallo; la acción se completa al recibir el último resultado. Conserva
las tiradas y efectos nativos, con crítico/20 natural/Hoja Fásica compactos y
colores semánticos. El modelo no añade costes de recursos a las acciones.
«Editar acciones» abre un controlador y formulario propios de Nueva: ajustes
personales, alta/baja de acciones propias y consulta de reglas vinculadas a
objetos. No monta el editor de Actual. Valida antes de escribir, conserva el
borrador ante conflictos y espera las escrituras al cerrar. El prototipo canónico
refleja estos recorridos sólo con datos sintéticos por personaje. Ver progreso
para las 262 pruebas acumuladas, revisión final de 106 pruebas y build; falta
verificar presentación, tiradas reales y dos clientes en TaleSpire. Actual
sigue por defecto y la elección permanece local.

Editor de magia del personaje · 2026-11-23: «Editar conjuros» abre una
vista y controlador propios de Nueva, sin montar el editor de Actual. Sólo
permite característica/bonos de lanzamiento, espacios personales y alta/baja de
conocidos desde referencias existentes; las reglas del conjuro son de consulta.
Los niveles vacíos y el catálogo se despliegan a pedido y las listas tienen
búsqueda/nivel y carga por bloques. Clase, origen y objetos conservan su gestión
actual. Parámetros/espacios se guardan en una única mutación validada, con
borrador conservado ante errores/conflictos y cierre que espera las escrituras.
El prototipo canónico refleja el alcance con datos sintéticos. Ver progreso
para las 210 pruebas, comprobaciones finales, build y revisión visual pendiente.
Actual sigue por defecto y la elección permanece local; no hubo migraciones
ni cambios de desarrollo en archivos de campaña.

Conjuros al recibir resultados · 2026-11-23: el flujo vigente sustituye
«Lanzar → Ataque → Daño». Empieza en Ataque o Daño según corresponda y sólo
registra el gasto al recibir el resultado final; después del ataque, una cruz
permite finalizar como fallo gastado sin daño. Lanzar queda para conjuros sin
tiradas. Los eventos nativos se correlacionan con el personaje y plan originales;
retiradas y errores permiten reintentar; un fallo al guardar el gasto no exige
repetir dados ya resueltos.
Los niveles son compactos, los botones usan colores semánticos y Filtros comparte
fila con búsqueda en las tres listas, desplegándose debajo. El prototipo muestra
el mismo recorrido con resultados explícitamente sintéticos. Ver progreso para
261 pruebas, build y validación real pendiente en TaleSpire. Actual sigue por
defecto y los pendientes se conservan sólo durante la sesión abierta.

Conjuros del 2026-11-23: Nueva reúne «Preparar conjuros» en la cabecera,
con preparación ordinaria y listas de clase compartidas. «Lanzar» registra el
lanzamiento con un clic desde la tarjeta; nivel, ritual y opciones de clase se
eligen allí. Luego aparece Ataque y después Daño cuando corresponden, con los
handlers y dados compartidos. Se conservan resoluciones tras el último espacio
y reintentos ante fallos sin volver a pagar. El prototipo canónico refleja el
recorrido con acciones sintéticas. Ver progreso para 234 pruebas, build y la
verificación pendiente en TaleSpire; Actual y la elección local se conservan.

Descanso/Recursos del 2026-11-22: Nueva presenta estado, cantidades y acciones
con los mismos estilos compactos de la ficha. Se mantienen handlers, límites y
binders de clase; se explican estados sin dados, agotados y sin espacios para
recuperar. El prototipo canónico comparte sólo los estilos y conserva su lógica
sintética. Actual permanece por defecto. Ver progreso para pruebas y revisión
visual pendiente por el bloqueo del control de navegador.

Persistencia y conjuros del 2026-11-22: las listas de Nueva usan preferencias
locales nativas de TaleSpire al estar dentro del juego, sin modificar el blob
de campaña; conservan el respaldo de navegador y su separación por campaña/rol.
Los botones de preparación reflejan el estado y Lanzar requiere disponibilidad
compartida; el prototipo aplica su condición sintética equivalente. Ver progreso
para validaciones y el cierre/reapertura real del juego que queda por comprobar.

Color de daño del 2026-11-21: las etiquetas de ataques y conjuros en ambas
interfaces, paneles y monstruos usan la paleta común por tipo, también para daños
mixtos y en ambos temas. El único prototipo conserva una copia embebida para
abrir offline. No cambia la ejecución de juego; revisar tras recargar TaleSpire.
Ver progreso para las comprobaciones completadas y límites.

Salvaciones del 2026-11-21: los indicadores de conjuros en ambas interfaces y
monstruos muestran ícono, característica abreviada del objetivo y dificultad
(`SAB 15`, por ejemplo); las ayudas mantienen el nombre completo y CD. Se
actualiza el único prototipo offline sin modificar comandos ni reglas. Ver
progreso para las 96 pruebas y la revisión visual pendiente en TaleSpire.

Corrección del 2026-11-21: ambas interfaces comparten ahora callbacks disponibles
antes del bundle y detección del API al inicializar, evitando entrar en modo
navegador antes de la inyección de TaleSpire. Actual y la elección local se
conservan. Antes de continuar la revisión visual, confirmar tras recargar que
desaparece el timeout y los botones generan dados en la bandeja; ver progreso.

Entrega del 2026-11-19: Nueva integra Lanzar/Ataque/Daño en las tarjetas,
ejecuta los usos ordinarios desde Ficha y presenta las elecciones de clase junto
al recurso. Descanso sólo contiene sus opciones y dados de golpe. Los paneles
de conjuro/objeto se limitan a esa entidad y aparecen dentro de su tarjeta;
preparación usa el comando directo o su lista de clase. No requieren abrir la
presentación de Actual. Se mantienen los handlers compartidos y sus validaciones,
los editores explícitos y los controles GM independientes. Actual sigue por defecto.
Los filtros pasan a preferencias del cliente/campaña/rol y sobreviven a cambios
de personaje y recargas; se sustituye su reinicio de la entrega histórica del
2026-11-17. No hay cambios del esquema de campaña ni sincronización de estas
preferencias entre jugadores. El prototipo conserva almacenamiento separado y
acciones sintéticas. Prioridad siguiente: revisión real de persistencia,
descansos, recursos y acciones integradas a distintos anchos, con recepción
remota y otro cliente en Actual. Ver progreso para pruebas y límites visuales.

Selección múltiple del 2026-11-17: los menús de criterios de las tres listas
permiten marcar varias casillas. Todos marca el conjunto, desmarcarlo lo vacía
y se muestra indeterminado cuando hay selección parcial. Las opciones se unen
con OR dentro de cada criterio y los criterios se cruzan con AND. Las fichas
arrastrables, las direcciones, Nombre A–Z fijo, privacidad y comandos se conservan.
Los menús mantienen foco/desplazamiento durante el marcado y la recepción.
Nueva y el prototipo offline comparten la presentación; no hay migraciones ni
cambios de reglas. Ver la última iteración de progreso para pruebas y revisión
visual pendiente de todas/algunas/ninguna opción y menús largos.

Revisión compacta del 2026-11-17: a pedido del usuario, las filas de criterios
se reemplazan por fichas contiguas arrastrables, con opciones de filtro y orden
en un único menú al pulsar. Mouse, táctil/lápiz y teclado usan el mismo cambio
local de prioridad; Nombre A–Z queda fijo. Se aplican a Nueva y al prototipo
offline manteniendo los filtros, privacidad y comportamiento de juego previos.
La validación visual siguiente se centra en envoltura, arrastre entre filas,
menús dentro del panel estrecho y foco/cancelación. Ver la última iteración de
progreso; no se afirma una nueva revisión visual en TaleSpire.

Entrega del 2026-11-17: las listas de Conjuros, Equipo y Acciones de Nueva
incorporan filtros combinables plegados, prioridades movibles y dirección por
criterio. El desempate final por nombre A–Z es fijo. Estado listo/no listo de
conjuros comparte el cálculo de los botones de Actual; no se añaden reglas ni
comandos de juego. Se mantienen ocultos los datos de objetos sin identificar
en opciones, contadores y orden. La configuración de listas vive en esta
ejecución local, con conservación durante navegación/recepción de cambios.
El único prototipo recibe el mismo patrón con datos sintéticos y SVG oficiales
offline; daño usa espadas cruzadas. Actual sigue por defecto y no hay migraciones.
Prioridad siguiente: revisión visual en TaleSpire de filtros, orden, anchos,
foco y táctil, seguida de la validación operativa y de dos clientes anterior.
Computer Use bloqueó la nueva pestaña por no poder determinar la URL de Chrome;
no se afirma validación visual nueva. Ver progreso para comprobaciones exactas.

Entrega del 2026-11-16: los paneles de personaje usan la presentación propia
de Nueva sin montar la ficha ni cargar los estilos de Actual. Los formularios,
bindings y comandos compartidos conservan las reglas y persistencia. Se completan
PG/descansos, dados de golpe, agotamiento e iniciativa, junto con navegación
de sección/Jugar/Editar que guarda primero el resumen y conserva errores y
conflictos. El CSS clásico y `GmApp` se cargan solo para controles de campaña GM,
fuera de la ficha. Actual sigue por defecto, elección local y sin migraciones.
La maqueta canónica no cambia. Pasaron las 76 pruebas específicas (22 del panel),
typecheck, build y comprobación de diff. La suite completa tuvo un único fallo
de foco en Progresión, corregido y cubierto en la repetición específica final;
ver progreso para el detalle de ejecución. Pendiente WebView a 320/440/640 px y sincronización de dos clientes:
el host de navegador y la captura nativa bloquearon la revisión visual.

Antecedente de la integración del 2026-11-15:

Ampliación funcional del 2026-11-15 por pedido explícito del usuario: Nueva
dentro de TaleSpire usa los datos reales y abre los controladores existentes
de juego/edición/GM en paneles integrados con estilos aislados. Incluye
Acciones, preparación/lanzamiento, inventario/transferencias, PG, descansos,
rasgos, progresión, notas y herramientas. Las definiciones de conjuros usan
el mismo catálogo/resolución que Actual, sin escribir al consultar. Cierre
con espera de operaciones y guardado; errores/conflictos preservan borradores.
Los formularios completos conservan su diseño previo. Actual sigue siendo
el valor por defecto, elección local y retorno sin migraciones; la maqueta
canónica sigue sintética. Las menciones de consulta siguientes son históricas.
Antes de ampliar el rediseño de formularios, validar WebView estrecho, foco,
táctil/temas, tiradas nativas y sincronización de dos clientes. Ver progreso.
Pasaron 1511 pruebas V2 en 172 archivos, 66 comprobaciones específicas finales,
typecheck y build; las pruebas DOM no verifican el aspecto real del WebView.

Ajuste posterior del 2026-11-15 en Nueva y HTML canónico: escuela del conjuro
en tooltip/nombre accesible del icono, con nivel visible. Acciones usa cabecera
y franja de datos compactas, como Conjuros/Equipo, sin filas reservadas si no
hay datos/controles. Pasan 48 pruebas, typecheck y build; inspección visual
pendiente. Se conserva el alcance previo de cada interfaz y de la maqueta.

Ajuste de densidad del 2026-11-15: Conjuros/Equipo comparten cabecera compacta
y franja flexible de estados/cifras, con los botones sintéticos del HTML en
esa misma franja. Menos padding, sangrías y filas separadas, conservando datos,
tooltips y tamaño táctil. Pasan typecheck, 48 pruebas y build; revisión visual
de alturas/saltos pendiente. Se mantiene el alcance previo de Nueva/Actual,
preferencia local y separación de la maqueta respecto de la campaña.

Revisión de Equipo del 2026-11-15: Nueva y el HTML canónico usan filas compactas
por categoría con cantidad/estados, cargas visuales, monedas y barra de carga.
Filtros/búsqueda locales sobre datos públicos: no revelan propiedades privadas
de objetos sin identificar. Nueva consulta las proyecciones existentes y las
operaciones reales siguen en Actual; el HTML conserva equipado/sintonía/uso,
transferencia y monedas sintéticos. Pasan typecheck, 48 pruebas y build;
inspección visual y comparación con Actual pendientes. Sin cambios de reglas,
preferencia local, Actual por defecto o campañas.

Revisión de Conjuros del 2026-11-15: Nueva → Turno y el HTML canónico comparten
tarjetas compactas por escuela, espacios con barra y contadores, preparación,
concentración/ritual y filtros/búsqueda locales. Las cifras de Nueva usan las
proyecciones existentes; se excluyen conjuros de objetos sin identificar.
Preparación y lanzamiento reales continúan en Actual; la maqueta conserva sus
operaciones sintéticas. Pasan typecheck, 46 pruebas y build. Pendientes inspección
visual estrecha/claro/oscuro y comparación con Actual. Se mantienen Actual por
defecto, preferencia local y retorno sin migración de campañas.

Ajuste posterior del 2026-11-15, exclusivo del prototipo: filtros y modos d20
comparten barra a 4 px, con Ventaja/Desventaja en fila flexible y candados.
Se conserva el área táctil. Pasan 18 pruebas; inspección visual posterior
pendiente. No cambia el alcance de consulta de Acciones en Nueva ni su build.

Revisión posterior, 2026-11-15: Acciones en Nueva → Turno y en el HTML canónico
usa filas compactas, iconos/colores por categoría, filtros locales con contador,
alcance/ataque/daño visibles y reglas desplegables. Los totales usan las mismas
proyecciones que Actual y los contadores excluyen acciones de objetos sin
identificar. Se conserva la consulta en Nueva y los controles sintéticos del
HTML; no se habilitan tiradas ni gastos reales nuevos. Sin cambios de reglas,
de Actual por defecto o de preferencia local. Pasan typecheck, 44 pruebas y
build; pendientes revisión visual estrecha/claro/oscuro y comparación con Actual.

Último ajuste, 2026-11-15: salvaciones de muerte en Nueva y en el HTML único
con panel rojo y progresión desde el centro hacia calavera roja (izquierda) y
corazón verde (derecha), tres marcas por lado con cruz/check. Los iconos de
los extremos registran fallo/éxito; reinicio y curación siguen disponibles.
Se retiran explicaciones permanentes y se conservan tooltips/nombres accesibles.
La presentación usa los mismos comandos compartidos y la maqueta conserva sus
acciones sintéticas. No cambia Actual, la preferencia local ni el tercer éxito
que recupera 1 PG. Pasan typecheck, 42 pruebas y build; inspección visual en
TaleSpire pendiente, incluyendo estados resueltos y panel estrecho.

Último ajuste, 2026-11-09: cabecera común con selector/Editar/Más opciones en
todas las secciones, sin clase repetida debajo del nombre. **El bloque completo
desde nivel hasta Desventaja está dentro de Ficha**, también en Personajes del
GM; no se repite en la cabecera ni en las demás vistas. Reúne cifras principales
y una franja de identidad/controles: valores sin títulos ni etiquetas visibles,
tooltips con los nombres de campo, Inspiración con nombre/estado en línea y
controles de 26 px para mouse (44 px táctiles). Modos apilados verde/rojo, PG
con barra y resaltado verde→rojo y elección de color mediante `editCharacter`
se conservan; nivel mantiene el aro de 54 px y PX en tooltip/panel.
Nueva y el único HTML de revisión conservan el mismo patrón. Actual continúa
por defecto, la elección de interfaz sigue local y la edición general/descansos
siguen en Actual. Inspección real dentro de TaleSpire pendiente.

Entrega vigente 2026-11-08: Nueva ya permite PX/subida guiada, inspiración,
ventaja/desventaja temporal o bloqueada y pruebas d20 de habilidades, atributos
y salvaciones, mediante lógica/comandos compartidos. A 0 PG solo permite gestionar
salvaciones de muerte y curar. El tercer éxito recupera 1 PG en una operación
atómica compartida con Actual (cambio pedido por el usuario). Selector local,
Actual por defecto y regreso siguen disponibles. Ataques/conjuros, descansos,
edición general y otras operaciones todavía se realizan desde Actual.
El texto siguiente conserva el contrato y antecedentes de las primeras entregas.

Entrega posterior autorizada el 2026-11-04: Nueva incorpora la Ficha compacta
revisada con personajes reales, iconos oficiales locales y tooltips de procedencia.
Usa las proyecciones del dominio, protege fuentes de objetos sin identificar y
marca los desgloses faltantes. El jugador inicia en Ficha; el GM entra por
Personajes. Las operaciones de la maqueta no se trasladaron: las acciones siguen
en Actual. Revisión visual en TaleSpire pendiente; contrato y próximos pasos en
`UI_REDESIGN_PLAN.md` y `UI_REDESIGN_PROGRESS.md`.

Corrección posterior a la primera prueba del usuario: los imports condicionales
se convertían, al minificar, en una carga con el CSS de Actual también para Nueva.
Se reemplazaron por un registro de loaders independientes. La nueva prueba V2
`interface-build.test.ts` comprueba los CSS del build real con minificación;
no basta con verificar imports simulados o el servidor de desarrollo.
Origen: el usuario pregunta cómo probar la interfaz nueva y volver a la actual
sin cambiar la experiencia de los demás jugadores.
Referencias: [plan](UI_REDESIGN_PLAN.md), [brief](UI_REDESIGN_BRIEF.md).

## Primera entrega implementada

El control «Interfaz» aparece sobre la aplicación y permanece disponible aunque
falle una vista. Permite elegir Actual o Nueva para la siguiente recarga; no
interrumpe ni recarga automáticamente una sesión de juego/edición. Guardar y
resolver las operaciones antes de usar Recargar de TaleSpire sigue siendo una
acción explícita del usuario. Ocultar el panel no aplica el cambio.

Nueva comenzó como piloto de lectura y ahora ofrece acceso a operaciones reales
en paneles integrados. Antes de recargar hay que cerrar/guardar esos paneles y
esperar las operaciones pendientes. La recuperación por URL permanece disponible.
La elección inicial continúa siendo Actual.

`src/main.ts` prepara los servicios compartidos y carga `classic-views.ts` o
`next/next-views.ts`. La presentación no seleccionada y su CSS no se importan.
Los controladores clásicos añaden ciclo de cierre/contexto para poder alojarse
en Nueva, conservando las operaciones compartidas. Sus estilos solo se cargan
dentro de un ShadowRoot al abrir un panel; no alteran la ficha compacta. El panel
GM arranca `GmApp` y su sincronización cuando se abre, con el runtime real.

Esta entrega adapta la propuesta inicial: el selector se aplica en la siguiente
recarga en lugar de intentar resolver todos los borradores y operaciones para
cambiar inmediatamente desde un editor activo. Esa transición inmediata queda
pendiente; ver el estado detallado y las pruebas en `UI_REDESIGN_PROGRESS.md`.

## Experiencia objetivo

La ubicación definitiva dentro de Ajustes se evaluará en el rediseño. La primera
entrega expone Interfaz sobre la aplicación, con dos opciones rotuladas:

- **Actual:** seleccionada por defecto durante la transición.
- **Nueva · en pruebas:** activación voluntaria en este cliente.

La elección se recuerda en el almacenamiento local de preferencias del cliente,
separado del documento de campaña. No se envía como cambio de personaje,
catálogo, permisos o estado de combate, ni como un mensaje para otros clientes.
Se conserva un regreso visible desde la nueva interfaz y un acceso de
recuperación durante el arranque que no dependa de que la nueva UI funcione.

La preferencia es por instalación/perfil local, no una configuración de todos
los miembros de la campaña ni una preferencia sincronizada entre equipos.
Si dos personas usan el mismo perfil local, pueden compartir la elección;
no se promete aislamiento por cuenta sin diseñarlo expresamente.

## Alcance de la independencia

Cada cliente puede mostrar una interfaz distinta sobre el mismo modelo de juego.
Ejemplo: el GM utiliza Actual, un jugador Nueva y otro Actual.

Cambiar de presentación no debe escribir cambios de campaña. Las acciones de
juego ejecutadas desde cualquiera de las dos interfaces conservan sus efectos
y se sincronizan como hoy. Gastar un recurso o aplicar daño desde Nueva cambia
los datos compartidos; volver a Actual muestra ese resultado. El selector no
restaura una copia anterior de la ficha ni revierte operaciones.

Una preferencia local limita el alcance de la elección visual. No impide que
un error en una operación de juego afecte datos compartidos: las operaciones
deben seguir usando la lógica existente y verificarse antes de habilitarlas.

## Fundamento en el código actual

- `src/ui/symbiote-preferences.ts` ya encapsula preferencias mediante
  `window.localStorage` con el prefijo `talespire-charsheet:v2:preference`.
  Captura errores para que una preferencia no bloquee el symbiote.
- `src/main.ts` prepara servicios e integraciones y arranca `BrowserApp` o
  `GmApp` según el entorno y rol. También abre fichas de jugador desde el GM.
- `BrowserApp` dispone de `savePendingChanges()` y `stop()`, pero no registra
  todas las funciones de desuscripción devueltas durante el arranque.
- `GmApp.stop()` libera polling y recursos de miniaturas; otras suscripciones
  de su arranque no se conservan para liberarlas allí.
- `FormDraftStore` mantiene borradores en memoria. Una recarga los pierde si
  no se guardan o resuelven expresamente antes de cambiar.
- `src/main.ts` importa estilos actuales globalmente. Cargar otra interfaz
  requiere aislar estilos y efectos de importación.
- El arranque del GM incluye sincronización de personajes y preparación de
  contenido. Su ejecución e idempotencia deben revisarse para que seleccionar
  o recuperar una vista no genere escrituras de campaña redundantes.

Estas observaciones justifican comenzar con recarga del panel en lugar de
mantener dos aplicaciones montadas o intercambiarlas en vivo inmediatamente.

## Arquitectura propuesta

Un arranque compartido establece el entorno, rol, permisos, repositorios,
operaciones e integraciones. Un contenedor de interfaz consulta la preferencia
local y carga únicamente la presentación elegida.

```text
Preferencia local → Contenedor de interfaz
                         ├─ Actual
                         └─ Nueva
                               ↓
              Casos de uso e integraciones compartidos
                               ↓
                    Mismos datos de campaña
```

Límites de implementación:

1. Mantener una única interfaz activa por panel. No arrancar ambas ocultando una
   con CSS: duplicaría suscripciones y podría duplicar efectos de juego.
2. Cargar el código de presentación elegido mediante importación diferida,
   evitando ejecutar módulos de la nueva UI para quienes usan Actual.
3. Compartir operaciones de dominio/aplicación y adaptadores. La nueva interfaz
   no reimplementa reglas, permisos, contadores ni escrituras de datos.
4. Extraer controladores de interacción reutilizables cuando una acción esté
   hoy acoplada a `BrowserApp` o `GmApp`. Cada extracción se verifica también
   con Actual antes de consumirla desde Nueva.
5. Separar estilos comunes de los específicos. El arranque no debe cargar
   globalmente el CSS de ambas presentaciones. Los estilos nuevos deben tener
   alcance de su raíz y no modificar controles de Actual o del arranque.
6. Mantener formatos y protocolo compatibles durante la convivencia. Un cambio
   de datos que requiera migración se evalúa como una entrega independiente.
7. Las fichas abiertas desde el GM deben respetar una regla explícita de selección
   de UI; propuesta inicial: la misma preferencia local del cliente, con regreso
   seguro al panel GM. Su ciclo de guardado/cierre debe cubrirse en pruebas.

Una clave candidata es `interface-version` dentro del prefijo existente, con
valores `classic` y `next`. Ausencia, valor inválido o versión no disponible
resuelven a Actual. El mecanismo concreto se confirmará al implementar.

## Cambio inmediato desde un editor: objetivo posterior

El procedimiento siguiente aún no está implementado. La primera entrega guarda
la preferencia sin interrumpir la sesión; no ejecuta automáticamente estos pasos.

1. El usuario elige la otra interfaz desde Ajustes.
2. Comprobar que no haya operaciones en curso, incluidos dados con resultados
   pendientes, guardados, transacciones de comercio o asistentes a medio confirmar.
   Esperar su resolución o mantener el selector temporalmente deshabilitado con
   explicación; no repetir ni cancelar transacciones por cambiar la UI.
3. Completar los guardados automáticos que ya correspondían. Si fallan o hay
   conflicto, permanecer en la vista actual mostrando el problema.
4. Resolver formularios de guardado explícito y borradores: ofrecer guardar,
   continuar editando o descartar expresamente. Cambiar de UI no equivale a
   confirmar una edición que el usuario no había enviado.
5. Recordar el personaje seleccionado y escribir solo la preferencia visual.
   No copiar ni exportar la campaña para realizar el cambio.
6. Recargar únicamente la WebView del symbiote mediante el mecanismo validado
   en TaleSpire; recuperar rol, acceso y datos vigentes. No se necesita reiniciar
   la partida ni recargar los clientes de los demás jugadores.

El reload debe validarse con la reinyección e inicialización del API. Si el
almacenamiento de preferencias no está disponible, informar que la elección
no pudo persistirse y mantener la vista actual; no entrar en un bucle de recarga.

Los registros e historiales que hoy solo viven en memoria pueden perderse con
una recarga. Inventariarlos antes de habilitar el selector. No prometer
continuidad de deshacer, filtros o registros de sesión sin implementar su
conservación. La protección de datos guardados y borradores es condición previa.

## Recuperación

El contenedor conserva un control «Usar interfaz actual» fuera de la UI nueva.
Puede añadirse un parámetro local de arranque como `?ui=classic` para diagnóstico,
sin modificar archivos de campaña ni el manifest de todos los usuarios.

Si la carga inicial de Nueva falla, presentar la recuperación y cambiar a
Actual con una recarga controlada. Esto también elimina posibles estilos
parcialmente cargados. Evitar reintentos infinitos.

Un fallo después de enviar una operación requiere consultar su resultado por
la ruta existente. No reproducir comandos al recuperarse ni interpretar volver
a Actual como deshacer datos. La recuperación visual no sustituye la revisión
de una operación fallida.

## Primer paso: contrato y referencia funcional

El trabajo de planificación previo consistió en convertir esta estrategia en
una especificación pequeña y verificable de la primera entrega, antes de
modificar el arranque. Abarcó cuatro partes:

1. **Recorrido del selector:** entrada en Ajustes, elección, tratamiento de
   cambios pendientes, recarga y retorno. Incluir su equivalente GM y la hoja
   que se abre desde el GM.
2. **Límite técnico:** señalar qué se extrae del arranque, dónde vive la
   preferencia, cómo se carga una única presentación y cómo se aíslan estilos.
   Mantener la selección de framework de Nueva abierta.
3. **Referencia funcional:** registrar el resultado esperado de abrir una ficha,
   tirar dados, modificar PG, gastar recursos, usar inventario y operar combate
   GM; mapear esos recorridos a pruebas existentes y revisión real en TaleSpire.
   Esta referencia permitirá comparar el antes y el después. No se ha medido aún.
4. **Aceptación y recuperación:** especificar cómo probar independencia entre
   clientes, conservación de datos y regreso a Actual ante fallos de Nueva.

El resultado implementado, sus módulos y las comprobaciones están en el
[documento de continuidad](UI_REDESIGN_PROGRESS.md). Nueva dispone de navegación
compacta con datos reales y paneles operativos compartidos. La adaptación visual
completa de esos formularios y la validación real en TaleSpire todavía faltan.

## Entregas propuestas

La revisión de diseño utiliza una única maqueta evolutiva:
`ui-redesign/compact-icon-sheet.html`. Sus operaciones son locales y sintéticas;
su cobertura visual no habilita acciones en Nueva ni sustituye las condiciones
de aceptación de las entregas. Actual sigue por defecto; ambas interfaces
ofrecen controles de juego compartidos.
La Ficha visual ya fue trasladada a Nueva para consulta de datos reales, con
recursos propios de aplicación. Se conserva el HTML como prototipo; no se
incrusta su estado ni se reutilizan sus operaciones sintéticas.
La capa interactiva posterior usa comandos reales y conserva pruebas de una sola
ejecución, errores, revisión/checksum y bloqueo a 0 PG. Ver resultados actuales
en el documento de continuidad; no confundirla con la cobertura total de Actual.
La maqueta incluye el selector de condiciones en grilla continua, buenas primero
y malas después, con lectura por columna y resumen permanente
de activas; su clasificación de presentación y sus cambios locales no modifican
reglas o datos de Actual. Ver el estado vigente en `UI_REDESIGN_PROGRESS.md`.
La Ficha reorganizada y las vistas previas por personaje de descansos/Recuperación
arcana también son prototipos locales. Antes de habilitarlas en Nueva se necesita
el plan derivado de comandos reales, sus validaciones y las comprobaciones de
equivalencia/cancelación/sincronización descritas en `UI_REDESIGN_PLAN.md`.

| Entrega | Resultado | Condición para habilitarla |
| --- | --- | --- |
| Base de convivencia | Preferencia local, selección de vista, aislamiento y recuperación; Actual sigue por defecto | Cambiar presentación sin operaciones ni escrituras de campaña adicionales; regresión de Actual verificada |
| Primer piloto | Nueva muestra una sección con lectura de datos y navegación | Recuperación, permisos y actualizaciones en ambos modos verificadas; indicar alcance disponible |
| Interacciones piloto | Nueva ejecuta acciones seleccionadas mediante operaciones compartidas | Equivalencia de resultados y una sola ejecución por interacción |
| Cobertura progresiva | Incorporar acciones, conjuros, ficha, equipo y herramientas GM por recorridos completos | Aceptación y retorno seguro de cada recorrido, manteniendo Actual disponible |
| Cierre de transición | Evaluar cambio de opción predeterminada y futura retirada de Actual | Cobertura funcional, uso real y recuperación revisados con el usuario |

El piloto no debe aparentar cobertura completa. Donde falte una función, ofrecer
una entrada clara para volver a Actual conservando el contexto soportado.

## Verificación necesaria

- Dos clientes con elecciones diferentes y roles distintos; cambiar uno no
  altera preferencia, navegación ni presentación del otro.
- Actuar desde Nueva, comprobar resultado en Actual de otro cliente y volver
  localmente a Actual sin perder ni repetir esa acción.
- Cambiar vista con autosave pendiente, fallo de guardado, borrador GM,
  asistente abierto y dados pendientes; comprobar cada bloqueo/continuación.
- Contar suscripciones y efectos tras varios cambios para descartar duplicación.
- Comprobar que elegir UI no añade revisiones o escrituras de campaña; separar
  de cambios concurrentes legítimos recibidos durante la prueba.
- Comprobar CSS, diálogos compartidos, hoja administrada por GM y carga diferida.
- Probar valor de preferencia inválido, almacenamiento bloqueado y fallo de
  carga de Nueva; recuperación a Actual sin bucle y sin repetir comandos.
- Verificar arranque real y recarga en TaleSpire, además de pruebas de navegador.

La implementación incluye pruebas automatizadas de preferencia, selección de
módulos, arranque, recuperación y lectura sin escrituras. Las pruebas reales
con dos clientes, recarga e integración visual en TaleSpire siguen pendientes.
En la validación original pasaron 1453 pruebas en 167 archivos, con concurrencia
acotada. La entrega posterior de Ficha pasó sus 40 pruebas específicas y build;
la regresión amplia tuvo un timeout del constructor de explorador que pasó al
repetirse aislado. Resultados, límites y comandos actuales en
`UI_REDESIGN_PROGRESS.md`; la validación visual real continúa pendiente.

## Referencias externas verificadas

[MDN: localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)
documenta almacenamiento por origen y persistencia entre sesiones; el
comportamiento de URLs `file:` no está definido uniformemente. Por eso la
persistencia real de la preferencia se verificará en la WebView de TaleSpire.

[API de TaleSpire: localStorage](https://symbiote-docs.talespire.com/api_doc_v0_1.md.html#calls/localstorage)
describe blobs locales del symbiote y sus ámbitos global/campaña. No son el
mismo almacenamiento que `window.localStorage`. Para este selector se propone
reutilizar las preferencias web existentes, sujeto a validación en el host.
No se propone editar blobs ni datos de campaña para guardar esta elección.
