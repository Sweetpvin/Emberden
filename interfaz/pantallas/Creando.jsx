// Pantalla 2: la barra de progreso mientras se descarga todo.

export default function Creando({ progreso }) {
  return (
    <section>
      <h1>Creando tu servidor</h1>
      <p className="intro" role="status">{progreso.texto}</p>
      <progress max={100} value={progreso.porcentaje} />
      <p className="nota">Puede tardar unos minutos. No cierres esta ventana.</p>
    </section>
  );
}
