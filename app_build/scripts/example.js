// =============================================================
// SCRIPT DE EJEMPLO: Login → capturar token → guardar en env vars
// =============================================================
//
// Cómo usarlo:
//   1. Copia este código en la sección "Pre-Request Script" del proyecto.
//   2. Define las variables de entorno BASE_URL, API_USER y API_PASS
//      en la sección "Variables" del proyecto.
//   3. El token quedará guardado en ACCESS_TOKEN y se adjuntará
//      automáticamente en cada request del proyecto.
//
// Variables requeridas en el proyecto:
//   BASE_URL  → p.ej. https://api.midominio.com
//   API_USER  → tu usuario de la API
//   API_PASS  → tu contraseña
//
// Variables que se guardarán automáticamente:
//   ACCESS_TOKEN   → token JWT / Bearer
//   REFRESH_TOKEN  → refresh token (si el endpoint lo devuelve)
//   USER_ID        → ID del usuario autenticado
// =============================================================

// --- 1. Verificar si ya tenemos un token válido ---
const existingToken = monkey.getEnvVar('ACCESS_TOKEN');

if (!existingToken) {
  console.log('🔐 No hay token activo. Iniciando autenticación...');

  try {
    // --- 2. Llamar al endpoint de login ---
    const loginResponse = await monkey.sendRequest({
      method: 'POST',
      url: monkey.getEnvVar('BASE_URL') + '/auth/login',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: {
        username: monkey.getEnvVar('API_USER'),
        password: monkey.getEnvVar('API_PASS')
      }
    });

    // --- 3. Validar la respuesta ---
    if (loginResponse.status === 200 && loginResponse.body) {
      const body = loginResponse.body;

      // Guardar access token (campo más común: access_token o token)
      const token = body.access_token || body.token || body.jwt;
      if (token) {
        monkey.setEnvVar('ACCESS_TOKEN', token);
        console.log('✅ ACCESS_TOKEN guardado en variables de entorno');
      }

      // Guardar refresh token si existe
      if (body.refresh_token) {
        monkey.setEnvVar('REFRESH_TOKEN', body.refresh_token);
        console.log('✅ REFRESH_TOKEN guardado');
      }

      // Guardar ID del usuario si existe
      if (body.user?.id) {
        monkey.setEnvVar('USER_ID', String(body.user.id));
        monkey.setEnvVar('USER_EMAIL', body.user.email || '');
        console.log(`✅ Sesión de usuario: ${body.user.email}`);
      }

    } else {
      console.error(`❌ Login fallido. Status: ${loginResponse.status}`);
    }

  } catch (err) {
    console.error('❌ Error al conectar con el servidor de auth: ' + err.message);
  }

} else {
  console.log('🔑 Token existente encontrado, reutilizando sesión');
}

// --- 4. Adjuntar el token al request actual (siempre) ---
const activeToken = monkey.getEnvVar('ACCESS_TOKEN');
if (activeToken) {
  req.setHeader('Authorization', 'Bearer ' + activeToken);
  console.log('🚀 Header Authorization adjuntado al request');
}
