// Pieza principal: recibe el estado del programa y elige qué pantalla mostrar.

import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Crear from './pantallas/Crear.jsx';
import Creando from './pantallas/Creando.jsx';
import Panel from './pantallas/Panel.jsx';

function App() {
  const [estado, setEstado] = useState(null); // viene de src/estado.js
  const [registro, setRegistro] = useState([]);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const cajaError = useRef(null);

  // Al abrir la ventana: pide el estado y escucha los cambios.
  useEffect(() => {
    emberden.alCambiar(setEstado);
    emberden.alEscribir((linea) => setRegistro((lineas) => [...lineas, linea].slice(-500)));
    emberden.estado().then(setEstado);
  }, []);

  // Muestra los errores que llegan del servidor.
  useEffect(() => setError(estado?.error || ''), [estado?.error]);
  useEffect(() => { if (error) cajaError.current.scrollIntoView({ block: 'center' }); }, [error]);

  // Los avisos desaparecen a los 3 segundos.
  useEffect(() => {
    if (!aviso) return;
    const reloj = setTimeout(() => setAviso(''), 3000);
    return () => clearTimeout(reloj);
  }, [aviso]);

  // Pide una acción a main.js. "mensaje" es el aviso si sale bien. Devuelve true o false.
  async function hacer(nombre, dato, mensaje) {
    setError('');
    const respuesta = await emberden.accion(nombre, dato);
    if (respuesta.error) {
      setError(respuesta.error);
      return false;
    }
    if (mensaje) setAviso(mensaje);
    return true;
  }

  if (!estado) return null;
  const { fase, config } = estado;

  return (
    <>
      <main>
        {error && <p id="error" className="error" role="alert" ref={cajaError}>{error}</p>}

        {/* Crear solo se oculta, para no perder lo escrito si la descarga falla. */}
        {!config && <Crear oculto={fase !== 'sin-crear'} hacer={hacer} />}
        {fase === 'creando' && <Creando progreso={estado.progreso} />}
        {config && fase !== 'creando' && <Panel estado={estado} registro={registro} hacer={hacer} />}
      </main>
      {aviso && <p id="aviso" className="aviso" role="status">{aviso}</p>}
    </>
  );
}

createRoot(document.getElementById('raiz')).render(<App />);
