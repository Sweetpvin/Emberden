// Conecta el servidor a internet con playit.gg, sin abrir puertos del router.
//
// Pasos:
//   1. Se abre una página de playit y la persona aprueba la conexión (solo la primera vez).
//   2. playit entrega una clave, que se guarda en "playit.toml".
//   3. Se enciende el programa de playit y se crea el "túnel".
//   4. playit devuelve la dirección que se comparte con los amigos.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { descargar } = require('./descargas');
const { estado, cambiar, cambiarInternet } = require('./estado');
const { PUERTO, explicar } = require('./servidor');

// Para actualizar playit: cambia la versión y las huellas sha256, que aparecen en
// https://github.com/playit-cloud/playit-agent/releases
const VERSION = 'v2.1.1';
const PROGRAMAS = {
  'linux-x64': ['playit-linux-amd64', 'b7ec3d5894257881b47b0955f67c5e23961338c934e5fdbbabfe44ad9330eb09'],
  'linux-arm64': ['playit-linux-aarch64', '99e3ad83e8c84976be530cd16f08edf952319cb4f3a3e84d2a2117e689c6373f'],
  'win32-x64': ['playitd-windows-x86_64-signed.exe', '7b39d362b045b929e93c52a389172bfc0f323c4e0578255854391a9478d0b636'],
};

let datos = '';
let abrirEnlace = () => {};
let programa = null; // playit cuando está encendido
let intento = 0;     // cambia al desconectar, para detener las esperas anteriores

function preparar(carpetaDatos, funcionAbrir) {
  datos = carpetaDatos;
  abrirEnlace = funcionAbrir;
}

const archivoClave = () => path.join(datos, 'playit.toml');
const yaConfigurado = () => fs.existsSync(archivoClave());
const esperar = (segundos) => new Promise((listo) => setTimeout(listo, segundos * 1000));

// Habla con playit. Devuelve { status, data }.
async function api(ruta, cuerpo, clave) {
  const respuesta = await fetch('https://api.playit.gg' + ruta, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(clave && { Authorization: `Agent-Key ${clave}` }) },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(20000),
  });
  if (respuesta.status === 429) throw new Error('playit está ocupado. Espera un minuto e inténtalo de nuevo.');
  const resultado = await respuesta.json();
  if (resultado.status === 'error') {
    if (resultado.data.type === 'auth') throw new Error('playit ya no reconoce este equipo. Pulsa "Olvidar conexión" y conéctalo otra vez.');
    throw new Error(`playit respondió con un error: ${JSON.stringify(resultado.data)}`);
  }
  return resultado;
}

async function conectar() {
  if (estado.internet.fase !== 'no') return;
  const mio = ++intento;
  const cancelado = () => mio !== intento;

  try {
    cambiar({ error: '' });
    cambiarInternet({ fase: 'conectando', error: '', direccion: '' });
    const ejecutable = await instalar();
    if (cancelado()) return;

    if (!yaConfigurado()) {
      const nueva = await pedirPermiso(cancelado);
      if (cancelado()) return;
      fs.writeFileSync(archivoClave(), `secret_key = "${nueva}"\n`, { mode: 0o600 });
    }
    const clave = fs.readFileSync(archivoClave(), 'utf8').match(/"(.+)"/)[1];

    cambiarInternet({ fase: 'conectando', enlace: '' });
    encenderPrograma(ejecutable);
    const direccion = await obtenerDireccion(clave, cancelado);
    if (cancelado()) return;
    cambiar({ error: '' });
    cambiarInternet({ fase: 'listo', direccion });
  } catch (error) {
    if (cancelado()) return;
    desconectar();
    cambiarInternet({ error: explicar(error) });
  }
}

function desconectar() {
  intento++;
  if (programa) {
    programa.stdin.end(); // playit se cierra solo cuando se corta esta conexión
    programa = null;
  }
  cambiarInternet({ fase: 'no', direccion: '', enlace: '', error: '' });
}

// Borra la clave de este equipo para poder usar otra cuenta de playit.
function olvidar() {
  desconectar();
  fs.rmSync(archivoClave(), { force: true });
}

async function instalar() {
  const opcion = PROGRAMAS[`${process.platform}-${process.arch}`];
  if (!opcion) throw new Error('playit no está disponible para este equipo.');
  const [nombre, sha256] = opcion;
  const destino = path.join(datos, `${VERSION}-${nombre}`);
  if (!fs.existsSync(destino)) {
    await descargar(`https://github.com/playit-cloud/playit-agent/releases/download/${VERSION}/${nombre}`, destino, sha256);
  }
  fs.chmodSync(destino, 0o755);
  return destino;
}

// Abre la página de playit y espera a que la persona apruebe. Devuelve la clave.
async function pedirPermiso(cancelado) {
  const codigo = crypto.randomBytes(5).toString('hex');
  const enlace = `https://playit.gg/claim/${codigo}`;
  const consulta = () => api('/claim/setup', { code: codigo, agent_type: 'self-managed', version: 'Emberden 0.1.0' });

  await consulta(); // registra el código antes de abrir la página
  cambiarInternet({ fase: 'esperando', enlace });
  abrirEnlace(enlace);

  while (!cancelado()) {
    const { status, data } = await consulta();
    if (status === 'fail') throw new Error('El enlace de playit caducó. Pulsa "Conectar" para crear otro.');
    if (data === 'UserRejected') throw new Error('La conexión se rechazó en la página de playit.');
    if (data === 'UserAccepted') {
      const canje = await api('/claim/exchange', { code: codigo });
      if (canje.status === 'success') return canje.data.secret_key;
    }
    await esperar(2);
  }
}

function encenderPrograma(ejecutable) {
  const mio = spawn(ejecutable, ['--secret-path', archivoClave(), '--ipc', 'stdio', '--log-path', path.join(datos, 'playit.log')], {
    windowsHide: true,
  });
  programa = mio;
  mio.stdin.on('error', () => {});
  mio.stdout.resume(); // no usamos lo que escribe, pero hay que leerlo para que no se bloquee
  mio.stderr.resume();
  const seCerro = () => {
    if (programa !== mio) return; // lo cerramos nosotros
    programa = null;
    desconectar();
    cambiarInternet({ error: 'Se cortó la conexión con playit. Pulsa "Conectar" para volver a intentarlo.' });
  };
  mio.on('error', seCerro);
  mio.on('close', seCerro);
}

// Busca el túnel de Minecraft y devuelve su dirección. Si no existe, intenta crearlo.
// Si no puede, NO cierra playit: pide crearlo en la web y sigue buscando hasta encontrarlo.
async function obtenerDireccion(clave, cancelado) {
  const esNuestro = (tunel) => tunel.tunnel_type === 'minecraft-java';
  let creado = false;
  let intentos = 0;

  while (!cancelado()) {
    const { data } = await api('/v1/agents/rundata', {}, clave);
    if (cancelado()) return;
    const tunel = data.tunnels.find(esNuestro);
    if (tunel && tunel.disabled_reason) throw new Error('El túnel está desactivado en playit. Revísalo en playit.gg.');
    if (tunel) return tunel.display_address;

    // Se intenta hasta 5 veces, porque playit puede tardar en reconocer el equipo.
    if (!creado && intentos < 5 && !data.pending.some(esNuestro)) {
      intentos++;
      try {
        await crearTunel(clave, data.agent_id);
        creado = true;
      } catch (error) {
        if (intentos === 5 && !cancelado()) pedirTunelManual(error.message);
      }
    }
    await esperar(3);
  }
}

// Explica cómo crear el túnel en la página de playit.
function pedirTunelManual(motivo) {
  cambiar({
    error: `Falta un paso en playit.gg: crea un túnel de tipo "Minecraft Java" con dirección 127.0.0.1 y puerto ${PUERTO}. ` +
      `Emberden lo detectará solo. (Motivo: ${motivo})`,
  });
  abrirEnlace('https://playit.gg/account/tunnels');
}

async function crearTunel(clave, agente) {
  const { status, data } = await api('/v1/tunnels/create', {
    name: 'Emberden',
    enabled: true,
    ports: { type: 'tunnel-type', details: 'minecraft-java' },
    origin: {
      type: 'agent',
      data: {
        agent_id: agente,
        config: { fields: [{ name: 'local_ip', value: '127.0.0.1' }, { name: 'local_port', value: String(PUERTO) }] },
      },
    },
    alloc: null,
    firewall_id: null,
  }, clave);
  if (status === 'success') return;
  if (data === 'RequiresVerifiedAccount') throw new Error('verifica tu correo en playit.gg');
  throw new Error(typeof data === 'string' ? data : JSON.stringify(data));
}

module.exports = { preparar, conectar, desconectar, olvidar, yaConfigurado };
