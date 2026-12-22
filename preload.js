// Puente seguro entre la ventana (interfaz) y el programa (main.js).

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('emberden', {
  estado: () => ipcRenderer.invoke('estado'),
  accion: (nombre, dato) => ipcRenderer.invoke('accion', nombre, dato),
  alCambiar: (funcion) => ipcRenderer.on('estado', (_evento, estado) => funcion(estado)),
  alEscribir: (funcion) => ipcRenderer.on('linea', (_evento, linea) => funcion(linea)),
});
