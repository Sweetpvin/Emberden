// Pantalla 1: el formulario para crear el servidor.

export default function Crear({ oculto, hacer }) {
  function enviar(evento) {
    evento.preventDefault();
    const datos = Object.fromEntries(new FormData(evento.target));
    hacer('crear', { ...datos, jugadores: Number(datos.jugadores), eula: datos.eula === 'on' });
  }

  return (
    <section hidden={oculto}>
      <h1>Crea tu servidor de Minecraft</h1>
      <p className="intro">Responde estas preguntas y Emberden se encarga del resto.</p>

      <form id="formulario" onSubmit={enviar}>
        <fieldset>
          <legend>¿Dónde juegan?</legend>
          <div className="opciones">
            <label><input type="radio" name="edicion" value="java" defaultChecked /><b>Java</b><small>Computadora</small></label>
            <label><input type="radio" name="edicion" value="bedrock" disabled /><b>Bedrock</b><small>Próximamente</small></label>
            <label><input type="radio" name="edicion" value="ambos" disabled /><b>Ambos</b><small>Próximamente</small></label>
          </div>
        </fieldset>

        <label className="campo">Nombre del servidor
          <input name="nombre" maxLength={40} required placeholder="El mundo de Ana" />
        </label>
        <label className="campo">Tu nombre en Minecraft
          <input name="dueno" required minLength={3} maxLength={16} pattern="[A-Za-z0-9_]+" spellCheck={false} title="Letras, números y guiones bajos" />
          <small>Escríbelo igual que aparece en el juego. Serás el administrador.</small>
        </label>

        <div className="fila">
          <label className="campo">Modo de juego
            <select name="modo">
              <option value="survival">Supervivencia</option>
              <option value="creative">Creativo</option>
            </select>
          </label>
          <label className="campo">Dificultad
            <select name="dificultad" defaultValue="normal">
              <option value="peaceful">Pacífico</option>
              <option value="easy">Fácil</option>
              <option value="normal">Normal</option>
              <option value="hard">Difícil</option>
            </select>
          </label>
          <label className="campo">Jugadores
            <input name="jugadores" type="number" min={1} max={50} defaultValue={10} required />
          </label>
        </div>

        <label className="casilla">
          <input type="checkbox" name="eula" required />
          <span>Acepto la <button type="button" className="enlace" onClick={() => hacer('abrirEula')}>licencia de Minecraft</button></span>
        </label>
        <button className="principal">Crear servidor</button>
      </form>
    </section>
  );
}
