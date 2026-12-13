# Rediseño de la interfaz del symbiote

Entrega 1.0.49 · 2026-12-13: versión y paquete local con los cambios desde
1.0.48 de Contenido GM, tarjetas, navegación, combate, retiro de herramientas y
Nueva predeterminada. Changelog de versión y descripción del commit en inglés
actualizados. Integridad, regresión y siguiente revisión en continuidad.

Predeterminada · 2026-12-13: por pedido del usuario, Nueva es la predeterminada
para GM y jugadores. Las elecciones explícitas locales siguen prevaleciendo y
se mantienen separadas por rol. Se actualizan selector, arranque y prototipo;
recuperación Tradicional y guardas de cambio se conservan. Las referencias
anteriores a Tradicional por defecto para GM son históricas.

GM / selección y combate · 2026-12-13: Personajes abre la ficha con el combo
de nombre, sin lista inicial; Combate no muestra ese selector. Acciones de
asociación, edición y apertura de ficha directamente en el detalle, sin Gestión.
Sólo se expande un participante; estados/estadísticas extra dentro del detalle,
personajes de consulta y sin Defensas en combate. Nueva y prototipo alineados;
se limpian avisos anteriores al navegar. Validaciones en continuidad. Siguiente
bloque: revisión en TaleSpire y Notas compartidas/privadas del GM.

GM / simplificación y tarjetas · 2026-12-13: navegación principal por encima
del selector de personaje. Se elimina Más general con Checklist, Tablas, Viaje
y salto, generador de PNJ, Referencias y Google Docs, además de su lógica
exclusiva. Sólo se conserva compatibilidad con archivos históricos. Contenido,
Monstruos y Combate comparten los estilos compactos del jugador; prototipo
canónico actualizado. Pasaron 331 pruebas, TypeScript y build. Falta revisión
visual en TaleSpire. Siguiente bloque: Notas compartidas/privadas y luego
Campaña/Biblioteca; las herramientas retiradas quedan fuera del plan.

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

Fecha de inicio: 2026-11-02.
Estado: implementación iniciada con autorización del usuario, 2026-11-03.
La base de convivencia y Nueva con acceso a los controles reales están implementadas. Para
continuar, leer primero [estado y siguiente tarea](UI_REDESIGN_PROGRESS.md).

Brief vigente: [objetivos, principios y ejemplos de aplicación](UI_REDESIGN_BRIEF.md).
Propuesta de transición: [convivencia y selector local de interfaz](UI_REDESIGN_ROLLOUT.md)
(actualizada con la primera implementación el 2026-11-03).

## Objetivo y forma de trabajo

Alcance de comerciantes · 2026-12-12: por decisión del usuario se retiran
Persuadir, Intimidar, Hurtar, Asaltar e Implantar pruebas junto a su automatización
de dificultad, reputación, sospecha y dados. Quedan intercambio y botín, precios,
fondos e inventario. La configuración GM se reduce a seis ajustes activos. El
formato histórico sólo se conserva para compatibilidad de datos; no sostiene
ninguna regla de juego. Prototipo y ambas interfaces reflejan la simplificación.
Validación y siguiente tarea en el documento de continuidad.

Buscadores · 2026-12-12: tras confirmar la mejora de velocidad, el usuario reporta
escritura intermitente. Se mantienen los campos al filtrar con un editor abierto,
se impide que una operación terminada robe foco a una interacción posterior,
y se conservan texto/selección durante actualizaciones del catálogo. El catálogo
de equipo actualiza resultados sin reemplazar su buscador. Validación: 148 pruebas
y dos regresiones adicionales, TypeScript y build; falta comprobar el teclado
nativo en TaleSpire. Ver continuidad para el próximo paso concreto.

Entrega 2026-12-12: las opciones muestran disponibles con los demás filtros y
búsqueda, excluyendo su propio criterio, en blanco sin paréntesis; conservan
el total anterior entre paréntesis. Nueva agrega historial por personaje para
comandos compartidos confirmados, Deshacer/Rehacer con controles de conflictos
y editores integrados minimizables. Se puede navegar y filtrar mientras guardan;
las escrituras incompatibles esperan. Se reutiliza la versión confirmada en vez
de releer la campaña después de cada operación. Ver límites y siguientes pasos
en el documento de continuidad: todavía falta validar la latencia en TaleSpire.

Bloqueo después del filtro · 2026-12-12: el usuario confirmó que diferir el
guardado sólo desplazó la pausa. Se eliminó el adaptador que leía/escribía el
blob global nativo; las preferencias de listas usan directamente su respaldo
local existente, por rol y campaña. Pasaron 146 pruebas y el build. Confirmación
en TaleSpire y detalles en [continuidad](UI_REDESIGN_PROGRESS.md). No reintroducir
almacenamiento nativo en operaciones de presentación.

Filtros de demora fija · 2026-12-12: ante seis segundos reportados en las tres
listas del personaje se separa su actualización de la pantalla general y se
retiran las escrituras de preferencias del clic. Los guardados se agrupan y se
fuerzan al cerrar/aplicar interfaz. Los editores específicos difieren el
controlador y creador completos (unos 555 KB); se retiran los extras de iconos y
fuentes no usados. Pasaron 251 pruebas en 15 archivos. Falta reproducir y medir
los seis segundos en TaleSpire; se añadió diagnóstico local por fases. Próximos
pasos y límites en [continuidad](UI_REDESIGN_PROGRESS.md).

Rendimiento · 2026-12-12: se conserva el DOM de las tarjetas al filtrar y se
reutiliza la proyección del personaje en esa operación. Las lecturas locales de
un envelope idéntico reutilizan su validación manteniendo objetos independientes.
Los conjuros se preparan al compilar, con paridad completa contra sus fuentes;
el equipo del creador se prepara por entrada solicitada. El benchmark sintético
muestra filtros de 163 a 78–85 ms y JavaScript inicial de 3,37 a 3,05 MB. Siguiente
prioridad: perfilar la WebView real y separar creación/progresión del arranque.
Métricas, límites, comandos y validaciones en [continuidad](UI_REDESIGN_PROGRESS.md).

Aprendizaje y filtros · 2026-12-12: Conjuros incluye un acceso directo a aprender.
El mago copia al libro con el comando de clase y sus costes, comprobaciones y
preparación; otros personajes conservan el alta manual. Los filtros compartidos
evitan opciones ocultas y cálculos de criterios innecesarios; las tarjetas de
jugador se reutilizan sólo durante cambios de filtros y se invalidan al cambiar
datos de juego. Prototipo único actualizado. La próxima tarea es comprobar la
copia y medir latencia con listas extensas en TaleSpire; detalles y validaciones
en [continuidad](UI_REDESIGN_PROGRESS.md).

Monstruos / coherencia con jugador · 2026-11-29: se sustituyen los controles
anteriores por los mismos criterios reordenables y tarjetas de Conjuros/Objetos.
Preferencias por campaña mediante el adaptador compartido, pestañas por criatura
y contenido construido al abrir. Los estilos de listas son compartidos; el
arrastre funciona dentro del host aislado GM. Prototipo actualizado. Pasaron
203 pruebas en 11 archivos, TypeScript y build. Próximo paso: revisar catálogo
extenso, tacto/teclado, ambos temas y dos clientes dentro de TaleSpire, siguiendo
los pasos del bloque más reciente de continuidad.

GM / Monstruos · 2026-11-29: sección independiente y operativa en Nueva, fuera
de Contenido. Catálogo compacto, filtros/orden persistentes, fichas desplegables
con iconos, salvaciones/daño semánticos y editor completo plegable. Comparte
controlador, comandos y paleta con el resto de Nueva; conserva borradores y
dados nativos. Prototipo único actualizado. Pasaron 198 pruebas en 9 archivos,
TypeScript y build. Siguiente paso: validación en TaleSpire en ambos temas,
320/440/640 px y dos clientes; ver pasos en continuidad. Tradicional conserva
sus vistas y las predeterminadas por rol.

Paleta GM · 2026-11-29: Combate en Nueva hereda sus colores del contenedor de
Nueva, evitando los tokens verdes y el acento inline de Tradicional dentro del
host aislado. Se conserva una sola fuente de paleta para claro/oscuro. Pasaron
15 comprobaciones focalizadas, TypeScript y build; revisión visual pendiente.

GM / Combate · 2026-11-29: Nueva monta el combate operativo en su sección,
con tarjetas compactas, turno/ronda y posición nativos, PG/CA/iniciativa,
estados por icono y pestañas de estado, pruebas, acciones, magia y gestión.
Reutiliza `GmApp` y comandos existentes mediante un presentador opcional; el
workspace comparte la instancia al navegar a contenido. Se conservan campos,
dados pendientes y las protecciones de interfaz. Tradicional mantiene diseño y
predeterminada. El prototipo único refleja el flujo sintético. Pasaron **249
pruebas en 14 archivos**, TypeScript y build; visual/dos clientes pendientes.
Comprobaciones y siguiente tarea en [continuidad](UI_REDESIGN_PROGRESS.md).

Comerciantes · 2026-11-29: Nueva presenta lista/selector de tiendas, Comprar y
Vender, tarjetas compactas de inventario, filtros y prioridades locales, saldos
previstos y revisión de carrito combinado. Otras interacciones y pruebas se
despliegan al pedirlas. Se conservan los comandos del controlador compartido,
la privacidad, los carritos de sesión y las protecciones de dados/guardado.
El prototipo único refleja el flujo sintético. Pasaron 227 pruebas en diez
archivos y TypeScript; build con salida retenida. Revisión visual y dos clientes
reales pendientes. Detalle y siguiente comprobación en
[continuidad](UI_REDESIGN_PROGRESS.md); la administración GM conserva su editor.

Revisión de ficha de mascota · 2026-11-28: selector compacto, franja
PG/CA/INIC/VEL, características/salvaciones con icono y modificador, y pestañas
Ficha/Acciones/Rasgos/Magia. Gestión y reglas avanzadas se despliegan al pedirlas;
el editor sigue la misma jerarquía. Actual y Nueva comparten panel y comandos,
con tooltips accesibles y CSS acotado que conserva esta densidad en ambas.
El prototipo único se alineó en el mismo archivo offline. Pasaron 173 pruebas
en siete archivos, TypeScript y build; la revisión visual a varios anchos y
el flujo real jugador/GM siguen pendientes. Pasos y límites en
[continuidad](UI_REDESIGN_PROGRESS.md).

Mascotas · 2026-11-28: sección compartida entre Nueva y Tradicional para copiar
un animal/monstruo, nombrarlo, editar su ficha y añadir rasgos/acciones. Usa
extras existentes y comandos de aplicación; no modifica el catálogo. El combate
las identifica como criaturas propias, con PG/condiciones sincronizados, dados
nativos y miniaturas, conservando las protecciones de borradores y operaciones
pendientes. El prototipo único incorpora el flujo sintético. Se verificaron
1730 casos, con repetición aislada correcta de una prueba de Explorador que
agotó su tiempo en paralelo; TypeScript y build pasaron. Detalle y revisión
real pendiente en [continuidad](UI_REDESIGN_PROGRESS.md).

Rasgos y progresión · 2026-11-28: implementadas páginas propias en Nueva y un
editor de grupos/rasgos con comandos compartidos y conservación de borradores.
Rasgos del resumen es plegable, con elección local por personaje. La lista usa
filtros y orden persistentes; los recursos de clase conservan sus operaciones
específicas. Progresión carga el historial compartido bajo demanda, sin
escrituras, y permite iniciar el asistente existente. El prototipo canónico
refleja estos recorridos con datos sintéticos. Pasaron TypeScript, 250 pruebas en
13 archivos y el build. Comprobaciones y revisión visual limitada por el
controlador del navegador se detallan
en [continuidad](UI_REDESIGN_PROGRESS.md).

Iniciativa desde la ficha · 2026-11-28: «INIC» en Nueva ejecuta la tirada
compartida con Tradicional, incluyendo bonos proyectados, condiciones, modos
temporales/fijados e inspiración armada. Se eliminó la sección independiente y
su envío manual. El cambio de interfaz comprueba las tiradas directas pendientes
aunque su controlador no haya abierto un panel. TypeScript y 225 pruebas en 12
archivos y el build pasaron; el prototipo canónico ya tenía el flujo sintético y
ahora incluye su regresión. Ver [continuidad](UI_REDESIGN_PROGRESS.md) para
límites de validación y comprobaciones pendientes dentro de TaleSpire.

Predeterminada por rol · 2026-11-27: por pedido del usuario, GM inicia en
Tradicional (Actual) y jugadores en Nueva si no hay elección explícita. El rol
se resuelve antes de importar la vista; las preferencias locales se separan por
rol. Interfaz ofrece Predeterminada y ambas versiones, con «Aplicar ahora» que
guarda y comprueba operaciones/borradores antes de recargar. Se conservan las
elecciones antiguas y la recuperación. El prototipo simula esta elección.
Pasaron 126 pruebas en cinco archivos, nueve de notas y TypeScript; ver
[continuidad](UI_REDESIGN_PROGRESS.md) para validación y revisión pendiente.
Este criterio sustituye las referencias históricas a Actual por defecto global.

Notas de campaña · 2026-11-27: sección compartida para cualquier miembro,
independiente del personaje, con creación y edición en Supabase. Actual, Nueva
y control GM usan el mismo panel; se conservan las notas personales y privadas.
La tabla `campaign_player_notes` tiene RLS y revisión por nota para conservar
borradores ante conflictos. Migración aplicada y prueba SQL con rollback
correcta; 186 pruebas en ocho archivos, TypeScript y build pasaron. El prototipo
canónico refleja notas compartidas y conflicto con datos sintéticos. Ver
[continuidad](UI_REDESIGN_PROGRESS.md) para los límites y siguiente revisión.

Inventario y pociones · 2026-11-26: el editor incorpora Equipo y sintonización
con comandos compartidos, estado y límite de tres objetos. Los consumibles de
curación dejan «Beber» visible y ocultan el receptor detrás de «Dar a…»; beber
siempre usa el portador y dar exige destinatario. Se conserva consumo/curación
atómicos. El prototipo canónico refleja ambos recorridos con datos sintéticos;
ver [continuidad](UI_REDESIGN_PROGRESS.md) para validación y revisión pendiente.

Descansos · 2026-11-26: implementada la preparación en Nueva antes de aplicar
efectos. El corto integra Dados de Golpe opcionales, uno por tirada, con
Constitución y resultados reales correlacionados; se guardan junto con la
recuperación en un comando atómico. El largo muestra una vista previa sin
tiradas y exige «Completar». Se conservan resultados ante fallos y se bloquea
aplicar una preparación sobre una ficha que cambió. El prototipo canónico sigue
el mismo recorrido con datos sintéticos. Pasaron 226 pruebas en 12 archivos,
TypeScript y build; quedan la revisión visual y dos clientes reales descritos
en [continuidad](UI_REDESIGN_PROGRESS.md). Actual y la preferencia local siguen
sin cambios de comportamiento.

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

Descanso y recursos del 2026-11-22: Nueva adopta la jerarquía compacta de la
ficha: estado cercano, acciones reconocibles, campos agrupados y reglas en
detalle. Los recursos reúnen nombre, usos, recuperación y acción; los paneles
de clase conservan los comandos compartidos. El único prototipo comparte estilos
y alinea su descanso al personaje seleccionado, manteniendo acciones sintéticas.
Ver progreso para las pruebas y el bloqueo que impidió la revisión visual.

Corrección del 2026-11-22: en TaleSpire las preferencias de filtros se respaldan
en el almacenamiento global local del Symbiote, con claves por campaña/rol/lista,
antes de montar Nueva. Las pruebas de reapertura borran el almacenamiento de la
WebView. Preparar/Despreparar/Cambiar preparación reflejan el estado real y Lanzar
se muestra sólo con disponibilidad compartida, incluidos rituales y usos sin
gasto válidos. Ver progreso para comprobaciones y reapertura pendiente en el juego.

Color por daño del 2026-11-21: los nombres de tipos de daño en ataques y conjuros
comparten paleta semántica en Nueva, Actual y paneles/monstruos. Cada tipo de daño
mixto recibe su propio color. Los temas claro/oscuro mantienen contraste de texto
y el prototipo embebe la misma paleta offline. Ver progreso para pruebas y la
comprobación visual pendiente en TaleSpire.

Presentación de salvaciones del 2026-11-21: cada indicador usa el ícono de
salvación, la característica del objetivo (FUE/DES/CON/INT/SAB/CAR) y la dificultad,
por ejemplo `SAB 15`. Se aplica en Nueva, lecturas/paneles compartidos y conjuros
de monstruos; el prototipo offline muestra `DES 15`. Revisar legibilidad a los
anchos previstos tras recargar TaleSpire. Ver progreso para checks y límites.

Corrección compartida del 2026-11-21: los callbacks se registran desde el HTML
antes del bundle y la elección de modo navegador espera a la carga de la página.
El API se relee al inicializar para conservar los dados nativos si TaleSpire lo
inyecta después del módulo. La siguiente comprobación es recargar en TaleSpire
y confirmar bandeja/resultados en Actual y Nueva; ver progreso para validación.

Actualización funcional del 2026-11-19: los filtros se conservan en preferencias
locales por cliente, campaña y rol, incluso al cambiar de personaje o recargar.
Esto reemplaza el reinicio por personaje descrito en las entregas históricas.
Descanso queda limitado a descansos y dados de golpe. Las acciones ofrecen
Lanzar/Ataque/Daño directamente; los recursos ordinarios ejecutan su uso y las
elecciones de clase se presentan junto al recurso. Conjuros y objetos se operan
dentro de su tarjeta, sin navegación general. Preparación usa el comando directo
o la lista de clase correspondiente. Los editores y controladores compartidos
conservan sus validaciones. El prototipo mantiene los flujos sintéticos y ahora
restaura los filtros desde preferencias propias offline. La próxima revisión
es el recorrido real de estos controles y su recepción remota en TaleSpire;
ver progreso para checks completados y límites, sin dar por validado el layout.

Ampliación de filtros del 2026-11-17: las opciones de cada criterio usan
casillas y permiten selección múltiple en Nueva y en el único prototipo.
Todos marca todas las opciones; desmarcarlo las vacía y su estado indeterminado
señala selección parcial. OR entre opciones del mismo criterio y AND entre
criterios, sin duplicar tarjetas. Se mantienen arrastre, dirección y Nombre A–Z,
con foco y desplazamiento del menú conservados al marcar o recibir cambios.
La validación visual siguiente debe incluir Todas/algunas/ninguna, varios
criterios combinados y listas largas de casillas con teclado/táctil. Ver progreso.

Corrección de presentación del 2026-11-17 tras la aclaración del usuario:
los criterios son fichas compactas una al lado de otra, reordenables arrastrando
con mouse/táctil/lápiz o con Alt + flechas. Al pulsar una ficha se despliega un
único menú de filtro y dirección, con controles alternativos de prioridad dentro
del menú. El nombre A–Z continúa fijo al final. El patrón se aplica a las tres
listas de Nueva y al único prototipo; los criterios y reglas anteriores se
conservan. El próximo recorrido visual debe comprobar arrastre entre filas,
menús cerca de los bordes, foco, Escape y táctil a 320/440/640 px. Ver progreso
para comprobaciones y límites. Las filas de la primera entrega quedan sustituidas.

Actualización del 2026-11-17: Conjuros, Equipo y Acciones de Nueva y del HTML
canónico tienen filtros combinables detrás de un botón cerrado inicialmente.
Cada criterio se puede subir/bajar e invertir de forma independiente; su posición
define la precedencia y el nombre A–Z siempre desempata al final. Conjuros usa
la misma disponibilidad de lanzamiento que Actual mediante un helper compartido;
Equipo protege los metadatos de objetos sin identificar antes de filtrar/ordenar.
Daño se representa con espadas cruzadas. Las preferencias de listas son locales
a la ejecución, conservadas al navegar/recibir cambios y reiniciadas al cambiar
personaje o campaña. El siguiente paso visual prioritario es recorrer estos
filtros a 320/440/640 px, claro/oscuro y teclado/táctil en TaleSpire; después seguir
con los paneles operativos y dos clientes. Ver progreso para pruebas y límites.

Actualización funcional del 2026-11-16: la ficha deja de montar la presentación
clásica en sus paneles. Nueva aporta barra de sección/Jugar/Editar, estilos propios
y controles de PG, descansos, dados de golpe, agotamiento e iniciativa. Reutiliza
los formularios y comandos compartidos de acciones, conjuros, inventario, rasgos,
progresión, notas, extras, comercio y biblioteca, con guardado antes de cambiar
sección/modo y conservación de borradores inválidos. Los controles de campaña GM
permanecen separados y se cargan bajo demanda. Actual por defecto, elección local
y maqueta sintética se conservan. Leer progreso para resultados de pruebas y
el bloqueo de la revisión visual. El siguiente paso es comprobar estos paneles
en TaleSpire, incluido foco, ancho estrecho, reglas de clase y dos clientes;
ya no hay que montar la ficha anterior para ejecutar sus comandos. Pasaron las
76 pruebas específicas finales, typecheck y build. La ejecución completa detectó
un único fallo de foco en Progresión; se corrigió y se verificó en la selección
final. Ver el registro exacto de ejecución y límites en progreso.

Antecedente de la integración del 2026-11-15:

Actualización funcional del 2026-11-15, autorizada por el usuario para Nueva
dentro de TaleSpire: las secciones leen campaña/catálogos reales y ofrecen
paneles integrados de juego, preparación, inventario, edición, recursos y GM.
Se reutilizan BrowserApp/GmApp y servicios de aplicación, con sus estilos
aislados; los formularios completos aún conservan su diseño anterior. El cierre
espera escrituras/guardado y conserva borradores ante errores/conflictos remotos.
Actual por defecto, preferencia local y prototipo sintético independientes.
Las menciones siguientes a consulta describen etapas anteriores. Ver progreso
para pruebas realizadas y validación pendiente en el WebView y con dos clientes.
Validación de esta entrega: 1511 pruebas V2 en 172 archivos, 66 específicas
tras los ajustes finales, typecheck, build y comprobación de diff correctos.

Ajuste posterior del 2026-11-15: escuela del conjuro solo en la ayuda de su
icono enfocable (nombre accesible, mouse/teclado/táctil); nivel visible junto
al nombre. Acciones adopta las tarjetas compactas de Conjuros/Equipo, con
activación en la cabecera y cifras/controles sintéticos en una franja flexible.
Se conservan todos los valores y reglas desplegables. Pasan 48 pruebas,
typecheck y build; revisión visual de foco, densidad y saltos pendiente.

Ajuste de densidad del 2026-11-15 en Nueva y HTML canónico: tarjetas de
Conjuros/Equipo con cabecera baja y una única franja flexible para estados,
cifras y controles sintéticos. Se eliminan filas/sangrías independientes,
se acercan escuela/tipo al nombre y se reduce padding/separación conservando
los datos, cifras de 12 px y áreas táctiles de 44 px. Pasan typecheck, 48 pruebas
y build; altura real, densidad y saltos a 320/440/640 px pendientes de revisión
visual. No se modifican las operaciones de consulta/juego de cada interfaz.

Revisión de Equipo del 2026-11-15 implementada en Nueva y en el HTML canónico:
filas con icono/color de categoría, cantidad, estados y detalles desplegables;
cabecera de monedas/peso, barra de carga y cargas de objetos. Búsqueda/filtros
locales compactos, aplicados a la proyección pública antes de contar objetos
sin identificar. Peso/capacidad de Nueva mediante `projectInventory`; se
conserva consulta y los controles sintéticos del HTML. Typecheck, 48 pruebas
y build pasan. Pendientes revisión visual a 320/440/640 px, contraste/táctil
y comparación de peso/monedas/estados con Actual.

Revisión de Conjuros del 2026-11-15 implementada en Nueva → Turno y en el
HTML canónico: iconos/colores por escuela, espacios con barra disponible/máximo,
estados de preparación, C/R con ayudas, búsqueda y filtros locales en barra
compacta. Tiempo/alcance/duración, ataque o CD y daño/curación visibles cuando
están registrados; proyecciones compartidas con Actual y reglas desplegables.
Nueva conserva consulta y el HTML sus recorridos sintéticos de preparación,
catálogo/lanzamiento/ritual. Sin reglas nuevas ni cambios de preferencia.
Typecheck, 46 pruebas y build pasan; falta revisión visual a 320/440/640 px
y comparación de cifras con Actual en escenarios de clase/objeto.

Corrección posterior del 2026-11-15, solo en la maqueta: filtros y modos d20
de Acciones comparten barra con 4 px entre ellos. Ventaja/Desventaja se disponen
en una fila flexible con sus candados, conservando el tamaño táctil. Pasan las
18 pruebas del HTML; falta revisar visualmente el espacio tras la captura del
usuario. Nueva conserva Acciones en consulta, sin estos controles de ejecución.

Siguiente revisión del 2026-11-15 implementada en Nueva → Turno y en Acciones
del HTML canónico: filas compactas con icono/color de categoría, filtros locales
con contador, alcance/ataque/daño a la vista y reglas desplegables. Ataques en
rojo suave, acciones ámbar, adicionales verde azulado, reacciones violeta y
otras neutras; texto/iconos acompañan el color. Las cifras usan proyecciones
compartidas y no se muestran ataques en acciones de otras categorías. Nueva
conserva consulta; la maqueta conserva sus controles sintéticos. Pasan typecheck,
44 pruebas y build; falta revisión visual en TaleSpire a 320/440/640 px.

Revisión 2026-11-15 implementada en Nueva y en el HTML canónico: salvaciones
de muerte en panel rojo, calavera/fallos a la izquierda y corazón/éxitos a la
derecha. Tres indicadores por lado avanzan desde 0 PG hacia cada extremo;
cruces/checks complementan el color. Sin párrafos explicativos: ayudas locales
y nombres accesibles, reinicio con icono y curación separada. Se conservan
comandos y reglas existentes. Typecheck, 42 pruebas y build pasan; revisión
visual a 320/440/640 px y dentro de TaleSpire pendiente. Ver progreso.

Revisión 2026-11-09 implementada en Nueva y en el HTML canónico: la cabecera
común contiene selector/Editar/Más opciones, sin repetir clase bajo el nombre.
Todo el bloque desde nivel hasta Desventaja queda al principio de Ficha:
fila de cifras principales y franja compartida de identidad/controles. Identidad
muestra valores presentes sin título ni etiquetas visibles, con nombres en
ayudas accesibles. Inspiración muestra nombre y estado en línea; los controles
usan 26 px para mouse y 44 px en táctil, con modos apilados y colores semánticos.
Se conserva color por personaje con el editor compartido y PG verde→rojo.
La edición general y los descansos siguen en Actual. Las pruebas y build pasan;
falta inspección visual en TaleSpire a 320/440/640 px. Ver límites en progreso.

Diseñar con el usuario la nueva experiencia del symbiote, elegir la tecnología
con criterios explícitos y documentar la implementación antes de aplicarla.
Este documento es el punto de entrada del trabajo y se actualizará con cada
decisión. No representa todavía una especificación aprobada.

Separaremos en cada revisión:

- **Hechos:** comportamiento comprobado en código o durante una revisión visual.
- **Propuestas:** alternativas que todavía se pueden modificar.
- **Decisiones:** elecciones expresamente acordadas con el usuario.
- **Pendientes:** preguntas o verificaciones necesarias para cerrar una etapa.

La planificación inicial fue seguida por autorización del usuario para comenzar
la implementación. El trabajo avanza por entregas documentadas, manteniendo
Actual por defecto y una entrada voluntaria al piloto de Nueva.

## Límites del proyecto

- Trabajar únicamente en `Talespire_CharSheet`.
- No editar ni construir el respaldo vecino `Toolset`.
- No modificar datos de campaña en `.localstorage/`.
- Usar datos ficticios en futuras maquetas y pruebas del rediseño.
- Conservar como punto de partida las reglas y operaciones existentes. Si un
  flujo necesita cambiar su comportamiento, documentarlo por separado.
- Para futuras construcciones con TaleSpire abierto, usar
  `npm run build:v2 -- --emptyOutDir=false`.

## Punto de partida comprobado

Revisión inicial de fuentes; todavía no se hizo una evaluación visual en
TaleSpire ni una medición de rendimiento.

| Área | Situación observada | Consecuencia para el diseño |
| --- | --- | --- |
| Aplicación | TypeScript, HTML y CSS; Vite para desarrollo y build | Existe una base funcional que podemos evaluar y reutilizar |
| Arquitectura | Capas `ui`, `application`, `domain` e `infrastructure` | Se puede plantear una renovación de presentación preservando operaciones de juego |
| Jugador | Modos Jugar/Editar; navegación por secciones | Habrá que decidir qué tareas pertenecen a la sesión y cuáles a la preparación |
| Navegación del jugador | Resumen, Acciones, Conjuros, Inventario, Comerciantes, Rasgos, Progresión, Notas, Extras y Campaña; esta última depende de la disponibilidad del lector | El mapa nuevo debe cubrir estas funciones aunque cambie su agrupación |
| GM | Combate, Personajes, Contenido, Campaña, Notas y Herramientas; Campaña es condicional | Requiere recorridos propios y patrones compartidos con el jugador |
| Sistema visual | Tokens CSS, temas claro/oscuro, acentos y primitivas compartidas | No partimos de cero al definir consistencia visual |
| Laboratorio | `ui-lab.html`, disponible con `npm run dev:ui` | Hay una superficie existente para futuras pruebas aisladas de componentes |
| Renderizado | Las vistas principales utilizan HTML generado y enlaces de eventos | Hay que evaluar actualización de pantalla, foco, scroll y formularios antes de elegir una estrategia |
| Integración | Arranque de navegador y de TaleSpire; adaptadores de dados, miniaturas y colaboración | Validar en navegador será insuficiente para dar por terminada la renovación |
| Verificación | Vitest, happy-dom y pruebas de interfaz, primitivas y temas | Se podrán preservar pruebas útiles y añadir cobertura de los comportamientos nuevos |

Fuentes locales:

- [Dependencias y comandos](../../package.json).
- [Arquitectura](ARCHITECTURE.md).
- [Sistema de diseño vigente](UI_DESIGN_SYSTEM.md).
- [Documentación de la ficha](PLAYER_INTERFACE.md).
- [Vista del jugador](../../src/ui/browser-app.ts).
- [Vista del GM](../../src/ui/gm-app.ts).
- [Punto de arranque](../../src/main.ts).
- [Laboratorio de componentes](../../src/ui/design-system/ui-lab.ts).

La lista de pestañas en `PLAYER_INTERFACE.md` no coincide por completo con la
lista actual del código. Para el inventario inicial se tomó el código; habrá
que reconciliar la documentación al cerrar el alcance.

## Recorrido propuesto

El orden siguiente es una propuesta de trabajo. Cada etapa produce material
revisable antes de pasar a decisiones que dependan de ella.

| Etapa | Trabajo | Entregable y condición para avanzar |
| --- | --- | --- |
| 1. Necesidades y alcance | Identificar usuarios, molestias, tareas frecuentes, funciones que conservar y prioridades | Brief con objetivos, exclusiones y ejemplos concretos acordados |
| 2. Auditoría de uso | Recorrer la interfaz actual, inventariar pantallas, registrar tamaños reales del panel y estados problemáticos | Inventario funcional y visual; problemas observados separados de preferencias |
| 3. Arquitectura de información | Agrupar funciones, diseñar navegación, distinguir tareas de partida y preparación | Mapa de pantallas y recorridos de jugador/GM acordados |
| 4. Distribución e interacción | Bocetar jerarquía, zonas persistentes, detalles, formularios y adaptación al ancho disponible | Wireframes de recorridos prioritarios y sus estados |
| 5. Dirección visual | Explorar estilo, tipografía, color, densidad, iconos y movimiento | Dirección elegida y especificación de componentes representativos |
| 6. Decisión técnica | Comparar alternativas a partir de las necesidades y restricciones comprobadas | Registro de decisión con evidencia, costes y estrategia de migración |
| 7. Especificación e implementación prevista | Detallar componentes, contratos de estado, integración, dependencias y orden de cambio | Plan por entregas con aceptación, pruebas y reversión |
| 8. Revisión del diseño completo | Comprobar cobertura funcional, coherencia y pendientes | Diseño y plan revisados con el usuario antes de implementar |
| 9. Implementación posterior | Construir por entregas pequeñas y verificar cada flujo | Cada entrega cumple su aceptación en navegador y, cuando corresponde, en TaleSpire |

La investigación técnica puede acompañar a los bocetos si una limitación
condiciona el diseño. La elección final debe responder a necesidades concretas.

## Preguntas de descubrimiento

Respuestas de la primera conversación:

1. El usuario confirmó **todo el symbiote, avanzando por etapas**.
2. El usuario percibe una interfaz organizada para mostrar toda la información,
   con poca jerarquía: textos y propiedades se pierden entre muchas opciones.
   Pide que el asistente explique y proponga el diseño teniendo en cuenta las
   funcionalidades y el uso. No se le pedirá que resuelva decisiones propias
   del diseño sin alternativas razonadas.

No se identificaron tres fallos independientes ni se midió todavía el problema.
La dificultad de jerarquía es el problema central comunicado, y se desarrolló
en el [brief](UI_REDESIGN_BRIEF.md).
3. El usuario confirmó el uso como panel lateral abierto durante gran parte de
   la partida. Sus dimensiones habituales todavía no se conocen.

Conversaciones siguientes, después de conocer las prioridades:

- ¿Qué funciona bien y conviene conservar?
- ¿Qué tamaño, resolución y escala tiene el panel lateral habitual?
- ¿Qué información debe permanecer visible durante el turno?
- ¿Qué tareas requieren demasiados clics, scroll o cambios de sección?
- ¿Se prefiere una estética de herramienta, de ficha de fantasía o una mezcla?
  ¿Hay referencias concretas y qué interesa de ellas?
- ¿Qué posibilidades de personalización son necesarias?
- ¿Qué necesidades de lectura, teclado y tamaño de controles hay que cubrir?

## Evaluación técnica pendiente

El documento vigente `UI_DESIGN_SYSTEM.md` registra la elección de TypeScript
y HTML nativo sin framework. Es un antecedente del proyecto; este rediseño
todavía no acordó conservar ni sustituir esa elección.

Alternativas a estudiar:

| Alternativa | Qué necesitamos comprobar |
| --- | --- |
| Evolucionar la UI nativa | Si la organización en componentes y las actualizaciones de DOM satisfacen las interacciones previstas |
| Incorporar una solución de componentes en partes delimitadas | Si puede convivir con las pantallas existentes con límites claros de DOM, estado, estilos y eventos |
| Migrar la capa de presentación a un framework | Si el beneficio justifica convertir vistas, adaptar pruebas y mantener temporalmente dos implementaciones |

Criterios de decisión: compatibilidad real con la WebView de TaleSpire,
mantenimiento, complejidad de estado, conservación de foco y borradores,
accesibilidad, aislamiento de estilos, rendimiento medido, tamaño de entrega,
facilidad de pruebas y coste de migración.

Antes de recomendar dependencias nuevas se consultará documentación oficial
vigente. No se fijaron framework, biblioteca visual, gestor de estado,
versiones nuevas ni cambios en servicios o datos.

## Contenido exigido al plan de implementación

Antes de empezar a modificar la aplicación, el plan deberá indicar:

- Alcance final, mapa de pantallas y prioridades de cada entrega.
- Flujo de cada acción principal y estados de carga, vacío, error, guardado,
  deshabilitado, conflicto y permisos que le correspondan.
- Comportamiento con panel estrecho, nombres largos y colecciones grandes.
- Sistema de componentes, tokens, iconos y reglas de interacción.
- Separación entre estado de vista, borradores y estado persistido de juego.
- Cómo se conservan búsquedas, selección, scroll, foco y cambios sin guardar
  frente a navegación y actualizaciones recibidas.
- Operaciones existentes que consume cada pantalla y adaptadores necesarios.
- Estrategia de convivencia de UI actual/nueva y forma de volver a la anterior.
- Archivos o módulos afectados, dependencias y condiciones de aceptación.
- Pruebas de comportamiento, revisión visual y comprobación dentro de TaleSpire.
- Actualización de documentación, empaquetado y entrega final.

El orden concreto de implementación y la pantalla piloto quedan pendientes del
alcance y de los recorridos elegidos. No se asignan plazos sin ese trabajo.

## Vista previa de recuperación: contrato pendiente de lógica real

Pedido del usuario: listar qué recuperará cada personaje al usar Recuperación
arcana o descansar, y completar las validaciones después de revisar el diseño.
El HTML ya representa el recorrido con datos sintéticos: selección de participantes,
antes → después, elecciones de espacios y botón de aplicación. No es una entrega
del motor de recuperación ni habilita escrituras en Nueva.

La implementación real deberá:

- Derivar el plan sin escrituras, aplicando los mismos comandos compartidos a
  copias del estado. Base existente: `applyCharacterResourceCommand` en
  `src/domain/character/character-resources.ts` y `arcane-recovery` en
  `src/domain/character/wizard-play.ts`. No mantener una segunda tabla de reglas
  de recuperación en la UI ni reutilizar `demoRecoveryPlan` del HTML.
- Devolver por personaje identidad, revisión, cambios automáticos antes/después,
  elecciones pendientes y motivos de indisponibilidad. Incluir PG y temporales,
  dados de golpe, espacios y sus orígenes, usos de rasgos, recursos de clase,
  efectos y objetos que realmente cambien. Mostrar también pérdidas/reinicios,
  no solo cantidades recuperadas.
- Separar recuperación automática de decisiones: gastar dados de golpe/curación,
  elegir espacios de Recuperación arcana y resolver recargas variables. Abrir,
  navegar o cancelar la vista previa no consume, tira ni guarda recursos.
- Respetar las restricciones que ya aplican las operaciones de juego: clase y
  nivel de clase, uso disponible, contexto de descanso y límites de espacios,
  recursos de pacto, tiempos de recuperación y excepciones de rasgos/equipo.
  La maqueta actual cubre solo ejemplos de Mago/Brujo/Guerrero y simplifica datos.
- Comprobar permisos y revisiones al aplicar; recalcular una vista previa que
  haya quedado desactualizada. Para descanso de grupo, definir comportamiento
  ante un fallo de un participante y comunicar el resultado por personaje,
  evitando repeticiones. El ejemplo local agrupa un único cambio deshacible;
  eso no demuestra transacciones ni sincronización reales.

Próximo trabajo de lógica, después de la revisión visual: inventariar casos de
las clases y equipos existentes, extraer/proponer el adaptador de vista previa,
y añadir pruebas de equivalencia entre lo previsto y lo aplicado, cancelación
sin efectos, conflictos y una sola ejecución. Hasta entonces Actual conserva
el comportamiento de juego y Nueva sigue en consulta.

## Procedencia numérica: contrato para la integración

La revisión de tooltips numéricos del 2026-11-04 requiere nombre, base y fuentes
de cada aporte, conservando signo y unidad. Una proyección compartida debe
producir el total, sus componentes y su procedencia; mostrar ese total y usarlo
en la acción. No recalcularlo con reglas paralelas dentro del tooltip.

Antes de implementarlo en Nueva:

1. Inventariar las propiedades y las fuentes que conserva el dominio: puntajes,
   competencia/pericia, rasgos, equipo, efectos/condiciones, valores manuales,
   recursos y máximos por nivel. Identificar procedencia faltante.
2. Definir un contrato con identificador/nombre permitido de fuente, contribución,
   signo/unidad y operaciones (sumas, multiplicadores, límites, sustituciones).
   Diferenciar base, ajustes aplicados y alternativas descartadas.
3. Proyectar permisos antes de mostrar nombres; no revelar objetos sin identificar
   ni datos del GM mediante el tooltip. Si falta procedencia, informar que el
   valor está registrado sin desglose; nunca inferir una causa por diferencia.
4. Probar equivalencia entre cálculo, presentación y comandos; efectos que
   aparecen/desaparecen, cambio de nivel/equipo, valores manuales y permisos.

El HTML contiene proyecciones locales de ejemplo y fuentes explícitas de
competencia/pericia/bonos. El usuario autorizó después la Ficha real de consulta:
`next-sheet.ts` ya usa `projectCharacterStatistics` y la proyección de lectura
`projectCharacterStatisticOrigins`. Esta última identifica fuentes conocidas,
respeta equipo efectivo/identificado y marca ajustes sin detalle. No cambia los
cálculos autoritativos existentes ni completa procedencia de CA, velocidad o
máximos de PG por nivel. Continúan pendientes el contrato exhaustivo de fuentes,
límites/sustituciones y la integración de acciones. El piloto sigue en consulta.

## Registro de decisiones

| ID | Estado | Registro |
| --- | --- | --- |
| D-001 | Confirmado por el usuario | Pensar y documentar diseño, tecnología y pasos intermedios antes de aplicarlos |
| D-002 | Confirmado por el usuario | Rediseñar todo el symbiote por etapas; primera experiencia a diseñar pendiente |
| D-003 | Problema confirmado; criterios propuestos | Mejorar jerarquía y lectura de textos y propiedades entre numerosas opciones; ver brief |
| D-004 | Pendiente | Navegación y distribución de información |
| D-005 | Pendiente | Dirección visual |
| D-006 | Pendiente | Tecnología de presentación y estrategia de migración |
| D-007 | Pendiente | Entregas de implementación y criterios de aceptación |
| D-008 | Confirmado por el usuario | El asistente debe explicar conceptos de UI y proponer su aplicación; el usuario aporta contexto de uso y revisa propuestas concretas |
| D-009 | Confirmado por el usuario | El symbiote se utiliza como panel lateral abierto durante gran parte de la partida |
| D-010 | Enfoque acordado con el usuario, 2026-11-03 | Convivencia de Actual y Nueva con selección local voluntaria, Actual por defecto y mismos datos de juego. Base implementada; validación real de convivencia pendiente; ver plan de convivencia |
| D-011 | Autorizado por el usuario, 2026-11-03 | Comenzar la implementación y mantener instrucciones claras de continuidad para próximas interacciones. Ver `UI_REDESIGN_PROGRESS.md` |
| D-012 | Implementación de primera entrega | Selección para la siguiente recarga, sin interrumpir la sesión activa; piloto de consulta con recuperación a Actual. El cambio inmediato desde un editor queda para una etapa posterior |
| D-013 | Evidencia del usuario y corrección implementada, 2026-11-03 | Selector funcional y captura GM sin estilos. Se corrigió el preload CSS del build minificado mediante loaders independientes y se añadió una prueba del artefacto de producción. Confirmación visual posterior pendiente |
| D-014 | Pedido vigente del usuario, 2026-11-03 | Capturas nuevas confirman el formato. Revisar lineamientos y ejemplos antes de aplicar nuevos cambios visuales; el verde se puede reemplazar. Tres alternativas propuestas, sin elección definitiva |
| D-015 | Feedback del usuario, 2026-11-03 | Fuentes/colores bien recibidos. Priorizar comunicación con iconos, abreviaturas y tooltips; PG con corazón y CA con escudo. Vocabulario y componentes desarrollados como propuesta en `UI_REDESIGN_ICONOGRAPHY.md`, pendientes de revisión |
| D-016 | Pedido del usuario, 2026-11-03 | Mantener una sola maqueta HTML completa y modificarla en cada revisión: `ui-redesign/compact-icon-sheet.html`. Reúne experiencias, pantallas, formularios y estados con datos de ejemplo; las maquetas previas quedan como antecedentes |
| D-017 | Modo de revisión confirmado y corregido, 2026-11-03 | El usuario abre el HTML canónico directamente. Se convirtió en documento autónomo con SVG oficiales y ayudas locales, sin visor ni conexión. Recargar ese archivo en Chrome/Edge para revisar cada cambio; conservar este flujo en las próximas iteraciones |
| D-018 | Pedido del usuario aplicado a la maqueta, 2026-11-03 | Agrupar habilidades por FUE/DES/CON/INT/SAB/CAR, ordenar alfabéticamente por nombre completo dentro de cada grupo y compartir el color de texto de su característica. CON indica que no tiene habilidades asociadas. Matices y lectura pendientes de revisión local |
| D-019 | Ajuste posterior del usuario aplicado a la maqueta, 2026-11-03 | Conservar orden y colores de D-018 en una sola grilla sin títulos de familia ni fila vacía de CON. Atributos/habilidades muestran icono y modificador por defecto; nombres/puntuación en tooltip. Clic tira directamente sin panel secundario; en la maqueta es un d20 local de ejemplo, sin integración de campaña |
| D-020 | Pedido del usuario aplicado a la maqueta, 2026-11-03 | Tooltips mínimos: habilidad = nombre; característica = nombre y puntaje base. No repetir modificador, familia ni instrucciones de clic |
| D-021 | Pedido del usuario aplicado a la maqueta, 2026-11-04 | Salvación justo debajo de su característica, como pareja vertical que conserva color y correspondencia al ajustar el ancho. Habilidades ordenadas de arriba hacia abajo por columna y después hacia la derecha, conservando la secuencia por característica y nombre |
| D-022 | Comparación solicitada, elección pendiente, 2026-11-04 | El usuario cuestionó el escudo compartido de CA/salvación. Comparador de tres candidatos para cada uno en el HTML canónico, con actualización local reversible. Propuesta del asistente: CA escudo y salvación círculo/check; no implica aprobación del usuario |
| D-023 | Elección confirmada por el usuario, 2026-11-04 | CA con armadura (`shirt`) y salvaciones con escudo/check (`shield-check`). Valores iniciales del HTML, incluida CA en combate GM. Comparador cerrado y restablecimiento a la elección aprobada. Resuelve D-022 |
| D-024 | Pedido del usuario aplicado a la maqueta, 2026-11-04 | Condiciones colapsables: cerradas muestran solo iconos activos; abiertas permiten activar/desactivar tocando cada icono, sin cierre automático. Tooltip solo con nombre. Patrón compartido de ficha, acompañantes y combate, con aislamiento por entidad y bloqueo de escritura en solo lectura |
| D-025 | Ajuste del usuario aplicado a la maqueta, 2026-11-04 | Condiciones buenas verdes a la izquierda y malas rojas a la derecha, ambas alfabéticas. Resumen de activas siempre bajo el título, idéntico al abrir/cerrar. Seleccionar mueve de disponibles al resumen resaltado; tocar una activa la devuelve al selector. Clasificación concreta de efectos contextuales propuesta para revisión |
| D-026 | Revisión posterior del usuario aplicada a la maqueta, 2026-11-04 | Eliminar las dos mitades/separación central de D-025. Condiciones en una grilla continua por columna, primero buenas verdes y después malas rojas, alfabéticas dentro de cada tipo. Mantener resumen permanente bajo el título, resaltado y traslado entre activas/disponibles |
| D-027 | Ajuste de tamaño solicitado, aplicado a la maqueta, 2026-11-04 | Catálogo confirmado: 26 condiciones (8 buenas y 18 malas). Botones más angostos y reparto de 13 columnas × 2 filas en panel habitual de 520 px; adaptación a menor ancho y puntero táctil, conservando orden, colores, iconos y resumen estable |
| D-028 | Propuesta de Ficha aprobada y aplicada a la maqueta, 2026-11-04 | Unificar identidad/selector y controles de edición; PG/CA/iniciativa/velocidad compactos, inspiración y descanso próximos, pasivas visibles, recursos en fila y competencias desplegables. Se descarta la franja automática de resultados de tiradas; se mantienen activación directa e historial opcional |
| D-029 | Diseño solicitado y lógica real pendiente, 2026-11-04 | Recuperación arcana y descansos deben mostrar recuperación por personaje antes de aplicar. Recorrido ilustrado con datos locales y cancelación sin consumo; cálculo completo y validaciones serán posteriores mediante comandos compartidos, no reglas duplicadas en UI |
| D-030 | Pedido del usuario aplicado a la maqueta, 2026-11-04 | Las seis características suman un fondo tenue del mismo color de su texto, al 12% como las condiciones seleccionadas. Identificación permanente, sin alterar acciones o selección; contraste calculado mínimo 5,15:1 |
| D-031 | Pedido del usuario aplicado a la maqueta, 2026-11-04 | Gestión de PG con cantidad y cuatro iconos directos: curar verde, dañar rojo, temporales azul y cancelar neutro; tooltips mínimos. Se retiran combo y Aplicar; cancelar no modifica datos y Enter en cantidad no aplica una operación implícita. Patrón compartido con criaturas GM, todavía sintético |
| D-032 | Pedido del usuario aplicado a la maqueta, 2026-11-04 | Tooltips numéricos con base y procedencia de aportes, incluidas habilidades, salvaciones, pasivas y velocidad. Sustituye la brevedad de D-020 para cifras; condiciones/acciones conservan nombres mínimos. Proyección local única para cifra, explicación y tirada; indicar desglose faltante sin inventarlo. Integración con fuentes del dominio pendiente |
| D-033 | Migración de consulta autorizada por el usuario, 2026-11-04 | Llevar Ficha rediseñada a Nueva con datos reales, iconos oficiales y tooltip propio. Jugador inicia en Ficha; GM accede por Personajes. Usar proyecciones del dominio y marcar fuentes faltantes. Sin comandos de juego, con Actual por defecto, selección local y regreso disponibles. Revisión visual en TaleSpire y primera tirada compartida son los próximos pasos |
| D-034 | Funciones solicitadas y conectadas, 2026-11-08 | Quitar Modificador; nivel/PX grande con progreso, umbral y asistente existente; inspiración Activar/Usar/Desactivar; ventaja/desventaja temporal o bloqueada; salvaciones a 0 PG y curación. Tercer éxito recupera 1 PG atómicamente mediante comando compartido también usado en Actual. Con 0 PG se bloquean otras acciones en Nueva. Pruebas de habilidades/atributos/salvaciones habilitadas con DiceRoller y lógica compartida; resto de recorridos sigue en Actual |
| D-035 | Revisión visual solicitada y aplicada, 2026-11-08 | Reducir nivel al aro de Actual (54 px), trasladar detalle PX a tooltip/desplegable y compactar cabecera completa. Inspiración 100 × 36 con texto de estado Inactiva/Disponible/En uso; resaltar activación y reforzar uso con fondo pleno/estrella rellena. Agrupar cifras principales y controles de sesión en filas adaptables, sin cambiar comandos ni reglas |

Cada nueva decisión incluirá motivo, alternativas consideradas, consecuencias
y evidencia de validación cuando corresponda.

## Próximo paso

Revisar la [distribución lateral inicial](UI_REDESIGN_LAYOUT.md), sus agrupaciones
y el boceto de conversación. Validar dimensiones reales antes de fijar tamaños.
Los recorridos de combate son una hipótesis para empezar el diseño; no fijan
todavía el orden de implementación ni excluyen los demás recorridos.

La base de convivencia ya está implementada y el usuario confirmó el selector.
La Ficha compacta revisada con el usuario ya está en Nueva para consulta con
personajes reales. Revisar ahora su presentación y tooltips dentro de TaleSpire,
comparar con Actual y registrar feedback antes de ampliar las acciones conectadas.
Seguir los pasos y límites del [documento de continuidad](UI_REDESIGN_PROGRESS.md).
La elección de framework y el diseño visual definitivo siguen abiertos.

El [vocabulario compacto, sus ayudas y recorridos](UI_REDESIGN_ICONOGRAPHY.md)
conserva como referencia de diseño la maqueta única
`ui-redesign/compact-icon-sheet.html`. Las siguientes revisiones amplían ese
mismo archivo, sin generar HTML nuevos, y se trasladan al código de Nueva cuando
corresponda. Los componentes de consulta ya usan datos/proyecciones reales;
las pruebas d20 de Ficha ya están conectadas mediante la lógica compartida.
Revisar ahora sus estados de inspiración/modos y muerte en TaleSpire; iniciativa,
ataques/conjuros y recuperaciones completas siguen como entregas posteriores.
