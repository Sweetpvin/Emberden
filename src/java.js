// Instala Java dentro de la carpeta de Emberden (no toca el resto del equipo).

const fs = require('fs');
const path = require('path');
const { pedirJSON, descargar, descomprimir } = require('./descargas');

const WINDOWS = process.platform === 'win32';

// Devuelve la ruta del programa "java" de la versión pedida.
function rutaJava(carpetaDatos, version) {
  return path.join(carpetaDatos, `java-${version}`, 'bin', WINDOWS ? 'java.exe' : 'java');
}

async function instalarJava(carpetaDatos, version, alAvanzar) {
  const java = rutaJava(carpetaDatos, version);
  if (fs.existsSync(java)) return;

  const sistema = WINDOWS ? 'windows' : 'linux';
  const procesador = !WINDOWS && process.arch === 'arm64' ? 'aarch64' : 'x64';
  const lista = await pedirJSON(
    `https://api.adoptium.net/v3/assets/latest/${version}/hotspot?architecture=${procesador}&image_type=jre&os=${sistema}`
  );
  if (!lista.length) throw new Error(`No se encontró Java ${version} para este equipo.`);

  const paquete = lista[0].binary.package;
  const comprimido = path.join(carpetaDatos, paquete.name);
  await descargar(paquete.link, comprimido, paquete.checksum, alAvanzar);

  // Se descomprime aparte y se renombra al final: así nunca queda un Java a medias.
  const definitiva = path.join(carpetaDatos, `java-${version}`);
  const temporal = definitiva + '-temporal';
  fs.rmSync(temporal, { recursive: true, force: true });
  await descomprimir(comprimido, temporal);
  fs.rmSync(definitiva, { recursive: true, force: true });
  fs.renameSync(temporal, definitiva);
  fs.rmSync(comprimido, { force: true });
}

module.exports = { instalarJava, rutaJava };
