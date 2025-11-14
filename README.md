# Proyecto Alarma Médica (MySQL + Express)

Pasos para ejecutar el proyecto:

1. Asegúrate de tener instalado **Node.js** (con `npm`) y **MySQL** en tu sistema.
2. Descomprime esta carpeta y abre el proyecto en Visual Studio Code.
3. Edita `modelos/conexion.js` y coloca tu usuario/contraseña de MySQL si no usas `root` sin contraseña.

Refactor notes:
- Auth logic consolidated: `modelos/modelo_usuario.js` (registro/autenticar) and `routes/usuarios.js` (endpoints `/usuarios/register`, `/usuarios/login`, `/usuarios/logout`).
- Session user is stored as `req.session.user = { id, correo }`.
- Alarmas model/controller updated to use the same DB pool (`db.js`) and promises: `modelos/modelo_alarma.js` and `controladores/controlador_alarmas.js`.
- Removed duplicate controller `controladores/controlador_usuarios.js` and legacy `modelos/conexion.js` (project uses `db.js` pool).

How to run after changes:
1. Configure DB in `db.js` if needed.
2. Start server: `node server.js` (or from your environment).
3. Visit `http://localhost:3000/usuarios/login` to register or login.

Firebase integration (optional)
- This repo includes optional Firebase integration for authentication (project name: alarma-01).
- Steps:
   1. Create a Firebase project named `alarma-01` at https://console.firebase.google.com.
   2. In Project Settings -> Service accounts create a new private key JSON and download it.
   3. Provide the service account JSON to the server either by setting environment variable `FIREBASE_SERVICE_ACCOUNT_PATH` to the file path, or `FIREBASE_SERVICE_ACCOUNT_JSON` with the JSON content.
   4. Provide your Firebase web app config in `firebase/client.js` for client-side usage.
   5. The server will use `verifyFirebase` middleware for `/alarmas` routes; clients should send Authorization: Bearer <ID_TOKEN> obtained via Firebase client SDK (getIdToken).

Note: If you don't configure Firebase admin, the middleware will fall back to the existing session-based auth (in `req.session.user`).
4. Ejecuta en la terminal del proyecto:
   ```bash
   npm install
   npm start
   ```
5. Abre en el navegador: http://localhost:3000
6. Regístrate, inicia sesión y crea alarmas. Cuando la hora y fecha coincidan, se reproducirá un sonido en la página (es posible que el navegador bloquee reproducción automática si no hubo interacción del usuario).

Nota: El proyecto ejecuta `init.sql` al arrancar para crear la base `medialarma` y las tablas si no existen.
