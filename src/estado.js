// Aquí vive TODO lo que la ventana necesita saber.
// Cuando algo cambia se llama a cambiar({...}) y la ventana se redibuja sola.

const estado = {
  // sin-crear | creando | apagado | encendiendo | encendido | apagando
  fase: 'sin-crear',
  progreso: { texto: '', porcentaje: 0 },
  error: '',
  config: null,          // lo que eligió la persona al crear el servidor
  conectados: [],        // jugadores que están dentro ahora
  invitados: [],         // jugadores que tienen permiso para entrar
  direccionCasa: '',     // para quienes están en el mismo wifi
  internet: {
    fase: 'no',          // no | esperando | conectando | listo
    direccion: '',
    enlace: '',          // página de playit que hay que aprobar
    error: '',
  },
};

let avisar = () => {};

function cambiar(cambios) {
  Object.assign(estado, cambios);
  avisar(estado);
}

function cambiarInternet(cambios) {
  cambiar({ internet: { ...estado.internet, ...cambios } });
}

function alCambiar(funcion) {
  avisar = funcion;
}

module.exports = { estado, cambiar, cambiarInternet, alCambiar };
