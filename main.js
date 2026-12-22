// Punto de entrada: abre la ventana y conecta los botones con las funciones de "src".

const path = require('path');
const fs = require('fs');
const { app, BrowserWindow, ipcMain, shell, dialog, clipboard } = require('electron');
const { estado, alCambiar } = require('./src/estado');
const servidor = require('./src/servidor');
const internet = require('./src/internet');

let ventana = null;
let cerrando = false;

// Lo que puede pedir la ventana. Para un botón nuevo, agrega aquí su acción.
const acciones = {
  crear: (opciones) => servidor.crear(opciones),
  encender: () => {
    servidor.encender();
    if (internet.yaConfigurado()) internet.conectar();
  },
  apagar: async () => {
    internet.desconectar();
    await servidor.apagar();
  },
  invitar: (nombre) => servidor.invitar(nombre),
  quitar: (nombre) => servidor.quitar(nombre),
  copiaDeSeguridad: () => servidor.hacerCopia(),
  conectarInternet: () => internet.conectar(),
  cancelarInternet: () => internet.desconectar(),
  olvidarInternet: () => internet.olvidar(),
  abrirCarpeta: () => shell.openPath(app.getPath('userData')),
  abrirEula: () => shell.openExternal('https://aka.ms/MinecraftEULA'),
  copiarTexto: (texto) => clipboard.writeText(String(texto)),
};

function enviar(canal, dato) {
  if (ventana && !ventana.isDestroyed()) ventana.webContents.send(canal, dato);
}

function abrirVentana() {
  ventana = new BrowserWindow({
    width: 760,
    height: 820,
    minWidth: 420,
    minHeight: 560,
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  ventana.loadFile(path.join(__dirname, 'interfaz', 'index.html'));

  // La ventana solo muestra nuestra interfaz, nunca otras páginas.
  ventana.webContents.on('will-navigate', (evento) => evento.preventDefault());
  ventana.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  // Si el servidor está encendido, se pregunta y se guarda el mundo antes de salir.
  ventana.on('close', async (evento) => {
    if (cerrando || ['sin-crear', 'creando', 'apagado'].includes(estado.fase)) return;
    evento.preventDefault();
    const { response } = await dialog.showMessageBox(ventana, {
      type: 'question',
      message: '¿Apagar el servidor y salir?',
      detail: 'El mundo se guardará. Tus amigos no podrán jugar hasta que lo enciendas otra vez.',
      buttons: ['Apagar y salir', 'Seguir jugando'],
      cancelId: 1,
      noLink: true,
    });
    if (response !== 0) return;
    await acciones.apagar();
    cerrando = true;
    app.quit();
  });
}

// Solo se permite una ventana de Emberden a la vez.
if (process.env.EMBERDEN_DATOS) app.setPath('userData', process.env.EMBERDEN_DATOS); // para pruebas
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { ventana.restore(); ventana.focus(); });

  app.whenReady().then(() => {
    const datos = app.getPath('userData');
    fs.mkdirSync(datos, { recursive: true });
    servidor.preparar(datos, (linea) => enviar('linea', linea));
    internet.preparar(datos, (enlace) => shell.openExternal(enlace));
    alCambiar((nuevo) => enviar('estado', nuevo));

    ipcMain.handle('estado', () => estado);
    ipcMain.handle('accion', async (_evento, nombre, dato) => {
      try {
        return { resultado: await acciones[nombre](dato) };
      } catch (error) {
        return { error: servidor.explicar(error) };
      }
    });
    abrirVentana();
  });

  app.on('window-all-closed', () => app.quit());
  app.on('will-quit', () => internet.desconectar());
}
