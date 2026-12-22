// Crea, enciende y apaga el servidor de Minecraft Java (usa Paper).

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const readline = require('readline');
const { pedirJSON, descargar } = require('./descargas');
const { instalarJava, rutaJava } = require('./java');
const { estado, cambiar } = require('./estado');

const PAPER = 'https://fill.papermc.io/v3/projects/paper';
const PUERTO = 25565;
const NOMBRE_VALIDO = /^[A-Za-z0-9_]{3,16}$/;

let datos = '';            // carpeta general de Emberden
let carpeta = '';          // carpeta del servidor
let proceso = null;        // el servidor cuando está encendido
let motivoFallo = '';      // explicación sencilla si algo sale mal
let alEscribirLinea = () => {};
const oyentes = new Set(); // funciones que esperan una respuesta del servidor

function preparar(carpetaDatos, funcionLinea) {
  datos = carpetaDatos;
  carpeta = path.join(datos, 'servidor');
  alEscribirLinea = funcionLinea;

  const archivo = path.join(datos, 'emberden.json');
  if (fs.existsSync(archivo)) {
    cambiar({ config: JSON.parse(fs.readFileSync(archivo, 'utf8')), fase: 'apagado' });
    leerInvitados();
  }
  cambiar({ direccionCasa: direccionCasa() });
}

function guardarConfig(config) {
  fs.writeFileSync(path.join(datos, 'emberden.json'), JSON.stringify(config, null, 2));
  cambiar({ config });
}

// ---------- Crear ----------

async function crear(opciones) {
  if (estado.fase !== 'sin-crear') return;
  revisarOpciones(opciones);
  const avance = (texto) => (porcentaje) => cambiar({ progreso: { texto, porcentaje } });

  cambiar({ fase: 'creando', error: '' });
  try {
    avance('Buscando la última versión estable de Minecraft…')(0);
    const version = await buscarVersion();

    avance('Descargando Java…')(0);
    await instalarJava(datos, version.java, avance('Descargando Java…'));

    const texto = `Descargando Minecraft ${version.numero}…`;
    avance(texto)(0);
    await descargar(version.url, path.join(carpeta, 'servidor.jar'), version.sha256, avance(texto));

    avance('Preparando tu mundo…')(100);
    escribirArchivos(opciones);
    guardarConfig({
      nombre: opciones.nombre.trim(),
      dueno: opciones.dueno,
      version: version.numero,
      java: version.java,
      memoria: memoriaRecomendada(),
      duenoAgregado: false,
    });
    cambiar({ fase: 'apagado' });
  } catch (error) {
    cambiar({ fase: 'sin-crear', error: explicar(error) });
    return;
  }
  encender();
}

function revisarOpciones(o) {
  if (!o.eula) throw new Error('Para crear el servidor hay que aceptar la licencia de Minecraft.');
  if (!o.nombre || !o.nombre.trim()) throw new Error('Escribe un nombre para el servidor.');
  if (!NOMBRE_VALIDO.test(o.dueno)) throw new Error('Tu nombre de Minecraft debe tener de 3 a 16 letras, números o guiones bajos.');
  if (!['survival', 'creative'].includes(o.modo)) throw new Error('Modo de juego no válido.');
  if (!['peaceful', 'easy', 'normal', 'hard'].includes(o.dificultad)) throw new Error('Dificultad no válida.');
  if (!Number.isInteger(o.jugadores) || o.jugadores < 1 || o.jugadores > 50) throw new Error('El número de jugadores debe estar entre 1 y 50.');
}

// Busca la versión más nueva que Paper marca como ESTABLE.
async function buscarVersion() {
  const proyecto = await pedirJSON(PAPER);
  const versiones = Object.values(proyecto.versions).flat().filter((v) => !v.includes('-'));

  for (const numero of versiones.slice(0, 8)) {
    const compilacion = await pedirJSON(`${PAPER}/versions/${numero}/builds/latest`);
    if (compilacion.channel !== 'STABLE') continue;
    const detalles = await pedirJSON(`${PAPER}/versions/${numero}`);
    const archivo = compilacion.downloads['server:default'];
    return {
      numero,
      java: detalles.version.java.version.minimum,
      url: archivo.url,
      sha256: archivo.checksums.sha256,
    };
  }
  throw new Error('No se encontró una versión estable de Minecraft. Inténtalo más tarde.');
}

function escribirArchivos(o) {
  // La persona aceptó la licencia marcando la casilla de la ventana.
  fs.writeFileSync(path.join(carpeta, 'eula.txt'), 'eula=true\n');

  const ajustes = {
    motd: o.nombre.trim(),
    gamemode: o.modo,
    difficulty: o.dificultad,
    'max-players': o.jugadores,
    'server-port': PUERTO,
    'online-mode': true,          // solo cuentas originales de Minecraft
    'white-list': true,           // solo entran los jugadores invitados
    'enforce-whitelist': true,
  };
  const texto = Object.entries(ajustes).map(([clave, valor]) => `${clave}=${escapar(String(valor))}`).join('\n');
  fs.writeFileSync(path.join(carpeta, 'server.properties'), texto + '\n');
}

// server.properties necesita las tildes y emojis escritos como \u00e1
function escapar(texto) {
  return texto
    .replace(/[\r\n]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/[^\x20-\x7e]/g, (letra) => '\\u' + letra.charCodeAt(0).toString(16).padStart(4, '0'));
}

// Usa un tercio de la memoria del equipo: mínimo 1 GB y máximo 6 GB.
function memoriaRecomendada() {
  const total = os.totalmem() / 1024 ** 3;
  return Math.min(6, Math.max(1, Math.floor(total / 3)));
}

// ---------- Encender y apagar ----------

function encender() {
  if (estado.fase !== 'apagado') return;
  const { java, memoria } = estado.config;
  motivoFallo = '';
  cambiar({ fase: 'encendiendo', error: '', conectados: [], direccionCasa: direccionCasa() });

  proceso = spawn(rutaJava(datos, java), [`-Xmx${memoria}G`, '-jar', 'servidor.jar', 'nogui'], {
    cwd: carpeta,
    windowsHide: true,
  });
  proceso.stdin.on('error', () => {}); // el servidor pudo cerrarse mientras le escribíamos
  proceso.on('error', (error) => { motivoFallo = explicar(error); });
  proceso.on('close', alCerrarse);
  readline.createInterface({ input: proceso.stdout }).on('line', leerLinea);
  readline.createInterface({ input: proceso.stderr }).on('line', leerLinea);
}

function alCerrarse() {
  const fueSinQuerer = estado.fase !== 'apagando';
  proceso = null;
  cambiar({
    fase: 'apagado',
    conectados: [],
    error: fueSinQuerer ? motivoFallo || 'El servidor se cerró de forma inesperada. Mira el registro para ver qué pasó.' : '',
  });
}

// Pide al servidor que guarde y se cierre. Termina cuando ya está apagado.
function apagar() {
  if (!proceso) return Promise.resolve();
  const actual = proceso;
  return new Promise((listo) => {
    actual.once('close', listo);
    if (estado.fase === 'apagando') return;
    cambiar({ fase: 'apagando' });
    escribir('stop');
    // Si en 60 segundos no se cerró, se fuerza.
    const limite = setTimeout(() => actual.kill('SIGKILL'), 60000);
    actual.once('close', () => clearTimeout(limite));
  });
}

function escribir(orden) {
  if (proceso) proceso.stdin.write(orden + '\n');
}

// Cada línea que escribe el servidor pasa por aquí.
function leerLinea(linea) {
  alEscribirLinea(linea);
  oyentes.forEach((oyente) => oyente(linea));

  if (estado.fase === 'encendiendo' && /INFO\]: Done \(/.test(linea)) {
    cambiar({ fase: 'encendido' });
    if (!estado.config.duenoAgregado) agregarDueno();
  }

  const entra = linea.match(/INFO\]: (\w{3,16}) joined the game$/);
  if (entra) cambiar({ conectados: [...new Set([...estado.conectados, entra[1]])] });
  const sale = linea.match(/INFO\]: (\w{3,16}) left the game$/);
  if (sale) cambiar({ conectados: estado.conectados.filter((nombre) => nombre !== sale[1]) });

  if (/FAILED TO BIND TO PORT/i.test(linea)) {
    motivoFallo = 'Ya hay otro servidor de Minecraft abierto en este equipo. Ciérralo e inténtalo de nuevo.';
  } else if (/OutOfMemoryError|Could not reserve enough space|insufficient memory/i.test(linea)) {
    motivoFallo = 'No hay memoria suficiente. Cierra otros programas e inténtalo de nuevo.';
  }
}

// ---------- Invitados ----------

// Manda una orden y espera la línea de respuesta que cumpla el patrón.
function preguntar(orden, patron) {
  return new Promise((bien, mal) => {
    const terminar = () => { oyentes.delete(oyente); clearTimeout(limite); };
    const oyente = (linea) => {
      if (patron.test(linea)) { terminar(); bien(linea); }
    };
    const limite = setTimeout(() => { terminar(); mal(new Error('El servidor no respondió. Inténtalo otra vez.')); }, 15000);
    oyentes.add(oyente);
    escribir(orden);
  });
}

async function invitar(nombre) {
  if (!NOMBRE_VALIDO.test(nombre)) throw new Error('Ese nombre no es válido. Escríbelo igual que aparece en Minecraft.');
  if (estado.fase !== 'encendido') throw new Error('Enciende el servidor para invitar jugadores.');
  const respuesta = await preguntar(`whitelist add ${nombre}`, /INFO\]: (Added .* to the whitelist|Player is already whitelisted|That player does not exist)/);
  if (respuesta.includes('does not exist')) throw new Error(`No existe ninguna cuenta de Minecraft Java llamada "${nombre}".`);
  leerInvitados();
}

async function quitar(nombre) {
  if (!NOMBRE_VALIDO.test(nombre)) return;
  if (estado.fase !== 'encendido') throw new Error('Enciende el servidor para quitar jugadores.');
  await preguntar(`whitelist remove ${nombre}`, /INFO\]: (Removed .* from the whitelist|Player is not whitelisted|That player does not exist)/);
  leerInvitados();
}

// La primera vez, quien crea el servidor queda invitado y como administrador.
async function agregarDueno() {
  const { dueno } = estado.config;
  try {
    await invitar(dueno);
    escribir(`op ${dueno}`);
    guardarConfig({ ...estado.config, duenoAgregado: true });
  } catch (error) {
    cambiar({ error: `No se pudo agregar a ${dueno}: ${error.message}` });
  }
}

function leerInvitados() {
  try {
    const lista = JSON.parse(fs.readFileSync(path.join(carpeta, 'whitelist.json'), 'utf8'));
    cambiar({ invitados: lista.map((jugador) => jugador.name) });
  } catch {
    cambiar({ invitados: [] }); // todavía no existe la lista
  }
}

// ---------- Copias de seguridad ----------

async function hacerCopia() {
  if (estado.fase !== 'apagado') throw new Error('Apaga el servidor antes de hacer la copia.');
  const mundos = fs.readdirSync(carpeta).filter((nombre) => /^world(_|$)/.test(nombre));
  if (!mundos.length) throw new Error('Todavía no hay ningún mundo que copiar.');

  const f = new Date();
  const dos = (n) => String(n).padStart(2, '0');
  const fecha = `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}_${dos(f.getHours())}-${dos(f.getMinutes())}-${dos(f.getSeconds())}`;
  const destino = path.join(datos, 'copias', fecha);
  for (const mundo of mundos) {
    await fs.promises.cp(path.join(carpeta, mundo), path.join(destino, mundo), { recursive: true });
  }
  return fecha;
}

// ---------- Ayudas ----------

// La dirección de este equipo dentro del wifi de casa.
function direccionCasa() {
  const virtuales = /^(docker|br-|veth|virbr|vmnet|vboxnet|tun|tap|wg|tailscale|zt)|virtual|vethernet/i;
  for (const [nombre, direcciones] of Object.entries(os.networkInterfaces())) {
    if (virtuales.test(nombre)) continue;
    const buena = direcciones.find((d) => d.family === 'IPv4' && !d.internal);
    if (buena) return buena.address;
  }
  return '';
}

function explicar(error) {
  if (error.message === 'fetch failed' || error.name === 'TimeoutError' || error.message === 'terminated') {
    return 'No hay conexión a internet o se cortó. Revísala e inténtalo de nuevo.';
  }
  if (error.code === 'ENOSPC') return 'No queda espacio en el disco.';
  if (error.code === 'ENOENT') return 'Falta un archivo del servidor.';
  return error.message;
}

module.exports = { PUERTO, preparar, crear, encender, apagar, invitar, quitar, hacerCopia, explicar, rutaCarpeta: () => carpeta };
