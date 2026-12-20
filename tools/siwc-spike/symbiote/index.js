const form = document.getElementById('probe');
const field = document.getElementById('url');
const panel = document.getElementById('panel');
const status = document.getElementById('status');
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!/^http:\/\/127\.0\.0\.1:18371\/probe\/[A-Za-z0-9_-]{32}\/$/.test(field.value.trim())) {
    status.textContent = 'Usá la URL exacta que imprime el auxiliar local. No pegues claves ni códigos de inicio de sesión.';
    return;
  }
  panel.src = field.value.trim();
  field.value = '';
  panel.hidden = false;
  status.textContent = 'Si el panel no carga en TaleSpire, esta integración todavía no está verificada.';
});
