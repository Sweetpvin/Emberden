// Pantalla 3: el panel para manejar el servidor.

import { useEffect, useRef } from 'react';

export default function Panel({ estado, registro, hacer }) {
  const { fase } = estado;
  return (
    <section>
      <Cabecera estado={estado} hacer={hacer} />
      {fase === 'encendido' && <ComoEntrar estado={estado} hacer={hacer} />}
      {fase === 'encendido' && <Invitados estado={estado} hacer={hacer} />}
      {fase === 'apagado' && (
        <div className="apagado">
          <button id="copia" onClick={() => hacer('copiaDeSeguridad', null, 'Copia del mundo guardada')}>Hacer copia del mundo</button>
          <p className="nota">Guarda una copia por si algo sale mal en el mundo.</p>
        </div>
      )}
      <Avanzadas registro={registro} hacer={hacer} />
    </section>
  );
}

function Cabecera({ estado, hacer }) {
  const { fase, config } = estado;
  const cuantos = estado.conectados.length;
  const textos = {
    apagado: 'Apagado',
    encendiendo: 'Encendiendo… la primera vez tarda un poco más',
    encendido: `Encendido · ${cuantos === 1 ? '1 jugador dentro' : `${cuantos} jugadores dentro`}`,
    apagando: 'Guardando el mundo y apagando…',
  };
  const apagado = fase === 'apagado';
  const ocupado = fase === 'encendiendo' || fase === 'apagando';

  return (
    <header className="cabecera">
      <div>
        <h1>{config.nombre}</h1>
        <p className={`situacion ${ocupado ? 'espera' : fase}`} role="status">{textos[fase]}</p>
      </div>
      <button
        id="interruptor"
        className={apagado ? 'principal' : 'principal apagar'}
        disabled={ocupado}
        onClick={() => hacer(apagado ? 'encender' : 'apagar')}
      >
        {apagado ? 'Encender' : 'Apagar'}
      </button>
    </header>
  );
}

function ComoEntrar({ estado, hacer }) {
  return (
    <>
      <h2>Cómo entrar</h2>
      <p className="nota">En Minecraft {estado.config.version}: Multijugador → Añadir servidor → pega la dirección.</p>
      <dl className="direcciones">
        <div><dt>Desde este equipo</dt><dd><Direccion texto="localhost" hacer={hacer} /></dd></div>
        {estado.direccionCasa && (
          <div><dt>Desde tu mismo wifi</dt><dd><Direccion texto={estado.direccionCasa} hacer={hacer} /></dd></div>
        )}
        <Internet internet={estado.internet} hacer={hacer} />
      </dl>
    </>
  );
}

function Direccion({ texto, hacer }) {
  return (
    <>
      <code>{texto}</code>
      <button onClick={() => hacer('copiarTexto', texto, 'Dirección copiada')}>Copiar</button>
    </>
  );
}

function Internet({ internet, hacer }) {
  const { fase, direccion, enlace, error } = internet;
  const cancelar = <button onClick={() => hacer('cancelarInternet')}>Cancelar</button>;
  const ayudas = {
    no: error || <PasosPlayit />,
    esperando: `Se abrió playit.gg en tu navegador. Inicia sesión y aprueba el agente. Si no se abrió, entra en ${enlace}`,
    conectando: 'Puede tardar un par de minutos.',
    listo: 'Comparte esta dirección con tus amigos e invítalos aquí abajo.',
  };

  return (
    <div>
      <dt>Desde internet</dt>
      <dd id="internet">
        {fase === 'no' && <button onClick={() => hacer('conectarInternet')}>Conectar</button>}
        {fase === 'esperando' && <>Esperando tu aprobación… {cancelar}</>}
        {fase === 'conectando' && <>Conectando… {cancelar}</>}
        {fase === 'listo' && <Direccion texto={direccion} hacer={hacer} />}
      </dd>
      <dd className={error ? 'ayuda mal' : 'ayuda'}>{ayudas[fase]}</dd>
    </div>
  );
}

// Explica qué hay que hacer en playit la primera vez.
function PasosPlayit() {
  return (
    <>
      Para jugar con amigos de otras casas se usa playit.gg. Es gratis, pero necesitas una cuenta. Solo la primera vez:
      <ol>
        <li>Pulsa Conectar e inicia sesión en la página que se abre.</li>
        <li>Aprueba el agente: así playit reconoce este equipo.</li>
        <li>Crea el túnel, que es la dirección para tus amigos. Emberden intenta crearlo solo; si no puede, te dirá qué datos poner.</li>
      </ol>
    </>
  );
}

function Invitados({ estado, hacer }) {
  async function invitar(evento) {
    evento.preventDefault();
    const formulario = evento.target;
    const nombre = formulario.elements.nombre.value;
    if (await hacer('invitar', nombre, `${nombre} ya puede entrar`)) formulario.reset();
  }

  return (
    <>
      <h2>Quién puede entrar</h2>
      <ul id="invitados" className="invitados">
        {estado.invitados.map((nombre) => (
          <li key={nombre}>
            <span>{nombre}{estado.conectados.includes(nombre) && <small>jugando ahora</small>}</span>
            <button onClick={() => hacer('quitar', nombre)}>Quitar</button>
          </li>
        ))}
      </ul>
      <form id="invitar" className="invitar" onSubmit={invitar}>
        <input name="nombre" required minLength={3} maxLength={16} pattern="[A-Za-z0-9_]+" spellCheck={false} aria-label="Nombre del jugador en Minecraft" placeholder="Nombre de tu amigo en Minecraft" />
        <button>Invitar</button>
      </form>
    </>
  );
}

function Avanzadas({ registro, hacer }) {
  const caja = useRef(null);
  // Baja siempre hasta la última línea del registro.
  useEffect(() => { caja.current.scrollTop = caja.current.scrollHeight; }, [registro]);

  return (
    <details>
      <summary>Opciones avanzadas</summary>
      <div className="botones">
        <button onClick={() => hacer('abrirCarpeta')}>Abrir carpeta</button>
        <button onClick={() => hacer('olvidarInternet', null, 'Conexión de playit olvidada')}>Olvidar conexión de playit</button>
      </div>
      <h2>Registro</h2>
      <pre id="registro" tabIndex={0} ref={caja}>{registro.join('\n')}</pre>
    </details>
  );
}
