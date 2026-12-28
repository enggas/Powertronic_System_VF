import { useMemo, useState } from 'react'
import Modal from '../components/Modal'
import ConfirmModal from '../components/ConfirmModal'
import { useToast } from '../hooks/useToast'
import { useComponentesInventario } from '../hooks/useComponentesInventario'
import ComponenteForm from '../../unidades/components/ComponenteForm'
import ComponentesFiltros from '../components/componentes/ComponentesFiltros'
import ComponentesTabla from '../components/componentes/ComponentesTabla'
import AsignarComponenteForm from '../components/componentes/AsignarComponenteForm'
import {
  desactivarSuelta,
  guardarSuelta,
  reactivarSuelta,
} from '../../unidades/services/inventarioService'
import { instalarPieza } from '../../unidades/services/equiposService'
import { tipoDePieza } from '../../unidades/utils/componentes'
import { mensajeError } from '../../productos/utils/errores'
import '../admin.css'

const FILTROS_INICIALES = { texto: '', tipo: '', estado: '', sucursal: '' }

export default function AdminComponentesPage() {
  const toast = useToast()
  const { datos, equipos, error, recargar } = useComponentesInventario()
  const [filtros, setFiltros] = useState(FILTROS_INICIALES)
  const [editando, setEditando] = useState(null)
  const [viendo, setViendo] = useState(null)
  const [asignando, setAsignando] = useState(null)
  const [confirmacion, setConfirmacion] = useState(null)
  const [ocupado, setOcupado] = useState(false)

  const setFiltro = (campo, valor) => setFiltros((f) => ({ ...f, [campo]: valor }))

  const visibles = useMemo(() => {
    const texto = filtros.texto.trim().toLowerCase()
    return (datos?.piezas ?? []).filter((c) => {
      if (filtros.tipo && tipoDePieza(c) !== filtros.tipo) return false
      if (filtros.estado === 'vendido' && !c.bloqueada) return false
      if (filtros.estado === 'activo' && !c.estado) return false
      if (filtros.estado === 'inactivo' && c.estado) return false
      if (filtros.sucursal && String(c.id_sucursal ?? '') !== filtros.sucursal) return false
      if (!texto) return true
      return `${c.nombre_componente} ${c.codigo_serial ?? ''}`.toLowerCase().includes(texto)
    })
  }, [datos, filtros])

  const ejecutar = async (accion, mensaje) => {
    setOcupado(true)
    try {
      const resultado = await accion()
      toast.exito(typeof mensaje === 'function' ? mensaje(resultado) : mensaje)
      setEditando(null)
      setAsignando(null)
      setConfirmacion(null)
      recargar()
    } catch (err) {
      toast.error(mensajeError(err))
    } finally {
      setOcupado(false)
    }
  }

  const confirmar = () => {
    if (!confirmacion) return
    const { accion, pieza } = confirmacion
    if (accion === 'desactivar') {
      ejecutar(() => desactivarSuelta(pieza.id_componente), 'Componente desactivado.')
    } else {
      ejecutar(() => reactivarSuelta(pieza.id_componente), 'Componente reactivado con stock 1.')
    }
  }

  const textosConfirmacion = (() => {
    if (!confirmacion) return {}
    const { accion, pieza } = confirmacion
    if (accion === 'desactivar') {
      return {
        titulo: 'Desactivar componente',
        mensaje: `¿Desactivar “${pieza.nombre_componente}”? Dejará de estar disponible para abonos, compras y ventas, pero conservará su historial.`,
        textoConfirmar: 'Desactivar',
        peligro: true,
      }
    }
    return {
      titulo: 'Reactivar componente',
      mensaje: `¿Reactivar “${pieza.nombre_componente}” con stock 1? Úselo solo si la pieza volvió al local o necesita habilitarse de nuevo.`,
      textoConfirmar: 'Reactivar',
      peligro: false,
    }
  })()

  return (
    <section className="modulo">
      <header className="modulo__encabezado">
        <div>
          <p className="modulo__grupo">Inventario</p>
          <h1 className="modulo__titulo">Componentes</h1>
          <p className="modulo__descripcion">
            Registro individual de piezas sueltas: CPU, RAM, discos, GPU, motherboard,
            batería, cargador y fuente de poder.
          </p>
        </div>
        <button
          type="button"
          className="btn btn--primario"
          disabled={!datos || ocupado}
          onClick={() => setEditando({})}
        >
          + Nuevo componente
        </button>
      </header>

      {error && (
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secundario btn--sm" onClick={recargar}>
            Reintentar
          </button>
        </div>
      )}

      {!datos && !error && (
        <div className="cargando">
          <span className="spinner" aria-hidden="true" />
          Cargando componentes…
        </div>
      )}

      {datos && (
        <>
          <ComponentesFiltros
            filtros={filtros}
            onCambiar={setFiltro}
            sucursales={datos.sucursales}
            total={datos.piezas.length}
            mostrados={visibles.length}
          />

          <ComponentesTabla
            piezas={visibles}
            ocupado={ocupado}
            onVer={setViendo}
            onEditar={setEditando}
            onAsignar={setAsignando}
            onDesactivar={(pieza) => setConfirmacion({ accion: 'desactivar', pieza })}
            onReactivar={(pieza) => setConfirmacion({ accion: 'reactivar', pieza })}
          />
        </>
      )}

      <Modal
        abierto={Boolean(editando)}
        titulo={editando?.id_componente ? 'Editar componente' : 'Nuevo componente'}
        onCerrar={() => setEditando(null)}
        ancho="lg"
        cerrarFuera={false}
      >
        {editando && datos && (
          <ComponenteForm
            key={editando.id_componente ?? 'nuevo'}
            pieza={editando}
            marcas={datos.marcas}
            sucursales={datos.sucursales}
            colores={datos.colores}
            enInventario
            ocupado={ocupado}
            onCancelar={() => setEditando(null)}
            onGuardar={(p) => ejecutar(() => guardarSuelta(p), 'Componente guardado.')}
          />
        )}
      </Modal>

      <Modal
        abierto={Boolean(viendo)}
        titulo="Detalle del componente"
        onCerrar={() => setViendo(null)}
        ancho="lg"
      >
        {viendo && datos && (
          <ComponenteForm
            key={`ver-${viendo.id_componente}`}
            pieza={viendo}
            marcas={datos.marcas}
            sucursales={datos.sucursales}
            colores={datos.colores}
            enInventario
            soloLectura
            onCancelar={() => setViendo(null)}
          />
        )}
      </Modal>

      <Modal
        abierto={Boolean(asignando)}
        titulo="Asignar componente a un equipo"
        onCerrar={() => setAsignando(null)}
        ancho="md"
        cerrarFuera={false}
      >
        {asignando && (
          <AsignarComponenteForm
            pieza={asignando}
            equipos={equipos}
            ocupado={ocupado}
            onCancelar={() => setAsignando(null)}
            onAsignar={({ idEquipo, mejora }) =>
              ejecutar(
                () => instalarPieza(idEquipo, asignando.id_componente, 1, mejora),
                'Componente asignado al equipo.',
              )
            }
          />
        )}
      </Modal>

      <ConfirmModal
        abierto={Boolean(confirmacion)}
        {...textosConfirmacion}
        procesando={ocupado}
        onConfirmar={confirmar}
        onCancelar={() => setConfirmacion(null)}
      />
    </section>
  )
}
