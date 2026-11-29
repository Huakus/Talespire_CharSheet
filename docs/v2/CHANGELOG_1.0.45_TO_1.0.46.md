# Cambios de versión: 1.0.45 → 1.0.46

Versión: **1.0.46** · 27 de noviembre de 2026.

## Interfaz por rol y elección local

- El GM inicia en **Tradicional (Actual)** y los jugadores en **Nueva** cuando
  no existe una elección explícita guardada. El rol se resuelve antes de cargar
  la presentación y sus estilos.
- El control **Interfaz** permite elegir Predeterminada, Tradicional o Nueva.
  **Aplicar ahora** comprueba guardados, borradores y operaciones pendientes
  antes de recargar. Las elecciones son locales y se separan por rol.
- Se respetan las elecciones explícitas antiguas. Para adoptar el nuevo valor
  del rol, elegí **Predeterminada → Aplicar ahora**. Se conserva la recuperación
  a Tradicional si falla el arranque.

## Acciones, conjuros y equipo en Nueva

- Tarjetas operativas con ataques, daño, curación, preparación y capacidades de
  objetos, mediante los comandos compartidos de la aplicación.
- Enviar dados a la bandeja no completa una resolución: se espera su resultado
  correlacionado. Los resultados repetidos o atrasados se ignoran; los errores
  de guardado conservan las tiradas para reintentar sin repetirlas.
- Editores propios para acciones, magia e inventario. Las referencias de reglas
  se consultan y los ajustes personales se editan sin sobrescribir el catálogo.
- Equipar, guardar, sintonizar y desintonizar desde el editor de inventario, con
  estado y límite de sintonización. Las pociones muestran **Beber** y **Dar a…**;
  la elección del receptor se despliega sólo cuando se necesita.
- Los objetos sin identificar muestran un nombre censurado y su apariencia.
  Sus propiedades ocultas no se filtran a búsquedas ni a los controles públicos.

## Descansos y recuperación

- Elegir un descanso prepara una vista previa; **Completar descanso** aplica
  sus efectos.
- El corto permite gastar Dados de Golpe opcionales, uno por tirada, sumando
  Constitución y el mínimo de Duradero cuando corresponda. Curación, gasto de
  dados y recuperación se guardan en una sola operación.
- El largo muestra la recuperación prevista sin tiradas, incluidos PG,
  recursos y hasta la mitad de los Dados de Golpe máximos, con mínimo uno.

## Notas compartidas de campaña

- Cualquier miembro puede crear y editar las notas compartidas de su campaña
  desde **Notas**, independientemente del personaje seleccionado.
- Se guardan en Supabase con permisos por membresía, actualizaciones Realtime
  y revisión por nota. Si dos jugadores editan la misma nota, se conserva el
  borrador local y se muestra la versión guardada para resolver el conflicto.
- Las notas personales y las privadas del GM se conservan. Las compartidas
  requieren conexión y usan una tabla propia; no forman parte de las
  exportaciones JSON de fichas o estado de campaña.
- La migración `20261127031723_campaign_player_notes.sql` ya está aplicada en
  la base conectada del proyecto. Otra instalación de backend necesita aplicar
  esa migración para habilitar las notas compartidas.

## Filtros, presentación y arranque

- Filtros combinables, selección múltiple y prioridades de orden arrastrables
  en Acciones, Conjuros y Equipo, con persistencia por cliente y campaña.
- Indicadores compactos de salvación y colores por tipo de daño compartidos
  entre fichas, paneles y monstruos.
- Correcciones de inicialización de TaleSpire y de recepción de resultados y
  retirada de dados nativos, también en fichas abiertas por el GM.
- Prototipo canónico actualizado, autocontenido y offline, con SVG oficiales
  embebidos y acciones sintéticas separadas de la aplicación real.

## Distribución

El paquete mod.io contiene ambas interfaces, sus módulos y estilos dinámicos,
las licencias y estas notas de versión. La verificación visual en TaleSpire y
las pruebas con dos clientes reales siguen pendientes; las comprobaciones
automatizadas y los pasos concretos están en `UI_REDESIGN_PROGRESS.md`.
