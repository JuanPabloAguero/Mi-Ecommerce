// Esperar a que el DOM esté completamente cargado antes de buscar el formulario
// Propósito: Dar feedback visual al usuario sobre errores en el registro de usuarios. La seguridad real está en el servidor (userSerivce.js)
document.addEventListener('DOMContentLoaded', () => {
  // Obtener el formulario de registro; salir si no existe en la página actual
  const form = document.querySelector('form');
  if (!form) return;

  // Referencias a los campos del formulario
  const firstNameInput = document.getElementById('firstName');
  const lastNameInput = document.getElementById('lastName');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');

  // Validar los campos antes de enviar el formulario al servidor
  form.addEventListener('submit', (e) => {
    const errors = [];

    // Leer y limpiar espacios en los campos de texto (excepto la contraseña)
    const firstName = firstNameInput ? firstNameInput.value.trim() : '';
    const lastName = lastNameInput ? lastNameInput.value.trim() : '';
    const email = emailInput ? emailInput.value.trim() : '';
    const password = passwordInput ? passwordInput.value : '';

    // Verificar que ningún campo obligatorio esté vacío
    if (!firstName) errors.push('El nombre no puede estar en blanco.');
    if (!lastName) errors.push('El apellido no puede estar en blanco.');
    if (!email) errors.push('El email no puede estar en blanco.');
    if (!password.trim()) errors.push('La contraseña no puede estar en blanco.');

    // Validar el formato básico del correo electrónico
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (email && !emailRegex.test(email)) {
      errors.push('El email no es válido.');
    }

    // Reglas de complejidad para la contraseña (si fue ingresada)
    if (password) {
      if (password.length < 8) errors.push('La contraseña debe tener al menos 8 caracteres.');
      if (!/[a-zA-Z]/.test(password)) errors.push('La contraseña debe incluir al menos una letra.');
      if (!/[0-9]/.test(password)) errors.push('La contraseña debe incluir al menos un número.');
      if (!/[!@#$%^&*(),.?"':{}|<>]/?.test(password)) {
        errors.push('La contraseña debe incluir al menos un carácter especial.');
      }

      // Evitar palabras comunes o el propio nombre del usuario dentro de la contraseña
      const forbidden = ['password', '1234', 'qwerty', 'miecommerce'];
      if (firstName) forbidden.push(firstName.toLowerCase());

      for (const str of forbidden) {
        if (password.toLowerCase().includes(str)) {
          errors.push(`La contraseña no puede contener la cadena prohibida: "${str}".`);
          break;
        }
      }

      // Impedir que la contraseña sea idéntica al email (compara en minúsculas)
      if (email && password.toLowerCase() === email.toLowerCase()) {
        errors.push('La contraseña no puede ser igual al email.');
      }
    }

    // Si hay errores, cancelar el envío y mostrar la lista arriba del formulario
    if (errors.length > 0) {
      e.preventDefault(); // Prevenir envío del formulario

      // Reutilizar el contenedor de errores o crearlo dinámicamente la primera vez
      let errorContainer = document.getElementById('error-list');
      if (!errorContainer) {
        errorContainer = document.createElement('div');
        errorContainer.id = 'error-list';
        errorContainer.style.color = '#e74c3c';
        errorContainer.style.marginBottom = '15px';
        form.prepend(errorContainer);
      }

      // Renderizar cada mensaje de error como un elemento de lista
      errorContainer.innerHTML = '<ul>' + errors.map(err => `<li>${err}</li>`).join('') + '</ul>';
    }
  });
});
