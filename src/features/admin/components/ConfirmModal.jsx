import Modal from './Modal'

export default function ConfirmModal({
  abierto,
  titulo,
  mensaje,
  textoConfirmar = 'Confirmar',
  peligro = false,
  procesando = false,
  onConfirmar,
  onCancelar,
}) {
  return (
    <Modal abierto={abierto} titulo={titulo} onCerrar={onCancelar} ancho="sm" bloqueado={procesando}>
      <p>{mensaje}</p>
      <div className="acciones-modal">
        <button type="button" className="btn btn--secundario" onClick={onCancelar} disabled={procesando}>
          Cancelar
        </button>
        <button
          type="button"
          className={`btn ${peligro ? 'btn--peligro' : 'btn--primario'}`}
          onClick={onConfirmar}
          disabled={procesando}
        >
          {procesando ? 'Procesando…' : textoConfirmar}
        </button>
      </div>
    </Modal>
  )
}