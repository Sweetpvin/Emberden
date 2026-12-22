# Guía del código de Emberden

Para descargar la app, mira el [README](README.md). Aquí se explica cómo funciona por dentro.

## Abrir la app

La primera vez, instala lo necesario con `npm install` y `npx electron --version`.
Después, en Linux: `./iniciar.sh`

Después de cambiar el código, cierra la app y ábrela otra vez con `./iniciar.sh`.
La interfaz usa React y ese archivo la compila solo. Si hay un error al escribir el código,
la app no se abre y la terminal te dice el archivo y la línea.

## Crear los programas de doble clic

Ejecuta `./crear-instaladores.sh`. Los programas quedan **fuera** del código,
en la carpeta de al lado `Emberden-programas`:

- `Emberden-Linux.deb`: para Debian, Ubuntu y Mint. Se instala y aparece en el menú
- `Emberden-Linux.AppImage`: para cualquier Linux, sin instalar
- `Emberden-Windows.exe`: para Windows, sin instalar

Quien los use no necesita Node.js ni este código. En GitHub, el código va en el
repositorio y los programas se suben aparte, en **Releases**.

- **AppImage:** si no abre, clic derecho → Propiedades → permitir ejecutar como programa.
- **Windows:** puede salir el aviso "Windows protegió su PC", porque el programa no está firmado.

Para publicar una versión nueva, sube el número de `version` en `package.json` y vuelve a crearlos.
El icono se cambia en `icono/icono.png`.

## Jugar por internet con playit.gg

Para que entren amigos de otras casas se necesita [playit.gg](https://playit.gg).
Es gratis, pero hay que crear una cuenta. Solo la primera vez:

1. Enciende el servidor y pulsa **Conectar**. Se abre la página de playit: inicia sesión.
2. Aprueba el **agente**, que es la forma en que playit reconoce tu equipo.
3. Crea el **túnel**, que es la dirección para tus amigos. Emberden intenta crearlo solo.
   Si no puede, créalo en la página: tipo **Minecraft Java**, dirección `127.0.0.1`, puerto `25565`.

Después, Emberden se conecta solo cada vez que enciendes el servidor.
Para jugar en el mismo equipo o en el mismo wifi no hace falta playit.

## Qué hay en cada archivo

| Archivo | Para qué sirve |
|---|---|
| `main.js` | Abre la ventana y tiene la lista de acciones de los botones |
| `preload.js` | Puente entre la ventana y el programa (casi nunca se toca) |
| `interfaz/App.jsx` | Pieza principal de React: elige qué pantalla mostrar |
| `interfaz/pantallas/Crear.jsx` | Formulario para crear el servidor |
| `interfaz/pantallas/Creando.jsx` | Barra de progreso |
| `interfaz/pantallas/Panel.jsx` | Panel: encender, direcciones, invitados y registro |
| `interfaz/estilo.css` | Colores y tamaños (los colores están al principio) |
| `interfaz/compilado/` | Se crea sola. No la edites |
| `src/estado.js` | Todo lo que la ventana necesita saber |
| `src/servidor.js` | Crear, encender, apagar, invitar y hacer copias |
| `src/internet.js` | Conexión con playit.gg |
| `src/java.js` | Instala Java |
| `src/descargas.js` | Descarga y descomprime archivos |

El recorrido es siempre el mismo:

    botón → acción en main.js → función en src/ → cambiar(...) → la ventana se redibuja

## Cambios comunes

**Agregar un botón**

1. En `interfaz/pantallas/Panel.jsx`:
   `<button onClick={() => hacer('saludar', null, 'Saludo enviado')}>Saludar</button>`
2. En `main.js`, dentro de `acciones`: `saludar: () => servidor.saludar(),`
3. En `src/servidor.js`, escribe la función y agrégala a `module.exports`:
   `function saludar() { escribir('say Hola a todos'); }`

**Cambiar los ajustes con los que nace un servidor:** `escribirArchivos` en `src/servidor.js`.

**Cambiar cuánta memoria usa:** `memoriaRecomendada` en `src/servidor.js`.

**Actualizar playit:** cambia `VERSION` y las huellas al principio de `src/internet.js`.

La versión de Minecraft y la de Java se eligen solas al crear el servidor.

## Dónde se guarda el servidor

En Linux, `~/.config/Emberden`. En Windows, `%APPDATA%\Emberden`.
También desde la app: Opciones avanzadas → Abrir carpeta.

- `servidor/`: el servidor y el mundo
- `copias/`: copias de seguridad
- `emberden.json`: datos del servidor (aquí se corrige `dueno` si se escribió mal)
- `playit.toml`: clave de playit. **No la compartas con nadie.**

**Recuperar una copia:** apaga el servidor, aparta las carpetas `world…` de `servidor/`
y pon en su lugar las de `copias/<fecha>/`.

**Empezar de cero:** cierra la app y mueve la carpeta de datos a otro sitio.

## Pendiente

- [ ] Bedrock
- [ ] Java y Bedrock juntos (Geyser + Floodgate)
