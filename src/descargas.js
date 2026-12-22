// Descargar archivos de internet y descomprimirlos.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

const NAVEGADOR = { 'User-Agent': 'Emberden/0.1.0' };

// Pide datos (JSON) a una dirección web.
async function pedirJSON(url) {
  const respuesta = await fetch(url, { headers: NAVEGADOR, signal: AbortSignal.timeout(30000) });
  if (!respuesta.ok) throw new Error(`No se pudo consultar ${new URL(url).host} (código ${respuesta.status}).`);
  return respuesta.json();
}

// Descarga un archivo y comprueba que llegó completo y sin alterar (sha256).
// "alAvanzar" recibe el porcentaje, de 0 a 100.
async function descargar(url, destino, sha256, alAvanzar = () => {}) {
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  const temporal = destino + '.parte';

  const respuesta = await fetch(url, { headers: NAVEGADOR });
  if (!respuesta.ok) throw new Error(`No se pudo descargar ${path.basename(destino)} (código ${respuesta.status}).`);

  const total = Number(respuesta.headers.get('content-length')) || 0;
  const huella = crypto.createHash('sha256');
  const archivo = await fs.promises.open(temporal, 'w');
  let recibido = 0;
  try {
    for await (const trozo of respuesta.body) {
      await archivo.writeFile(trozo);
      huella.update(trozo);
      recibido += trozo.length;
      if (total) alAvanzar(Math.round((recibido / total) * 100));
    }
  } finally {
    await archivo.close();
  }

  if (huella.digest('hex') !== sha256) {
    fs.rmSync(temporal, { force: true });
    throw new Error(`La descarga de ${path.basename(destino)} llegó dañada. Inténtalo otra vez.`);
  }
  fs.renameSync(temporal, destino);
}

// Descomprime .zip (Windows) o .tar.gz (Linux) con el programa "tar",
// que ya viene incluido en Linux y en Windows 10 y 11.
function descomprimir(archivo, carpeta) {
  fs.mkdirSync(carpeta, { recursive: true });
  const tar = process.platform === 'win32'
    ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe')
    : 'tar';
  return new Promise((bien, mal) => {
    const proceso = spawn(tar, ['-xf', archivo, '-C', carpeta, '--strip-components=1'], { windowsHide: true });
    proceso.on('error', mal);
    proceso.on('close', (codigo) => {
      if (codigo === 0) bien();
      else mal(new Error(`No se pudo descomprimir ${path.basename(archivo)}.`));
    });
  });
}

module.exports = { pedirJSON, descargar, descomprimir };
