import { useEffect, useState } from "react";
import { api } from "./api";
import "./promociones.css";

const formularioInicial = {
  nombre: "",
  descripcion: "",
  fecha_inicio: "",
  fecha_fin: "",
  estado: "activa"
};

const asignacionInicial = {
  id_cliente: "",
  id_promocion: ""
};

function obtenerFechaActual() {
  const fecha = new Date();
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");

  return `${anio}-${mes}-${dia}`;
}

function formatearFecha(fecha) {
  if (!fecha) {
    return "—";
  }

  return String(fecha).slice(0, 10);
}

function Promociones() {
  
  const [promociones, setPromociones] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [asignaciones, setAsignaciones] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [consultando, setConsultando] = useState(false);

  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const [formulario, setFormulario] = useState(formularioInicial);
  const [editando, setEditando] = useState(null);

  const [asignacion, setAsignacion] = useState(asignacionInicial);
  const [clientePersonalizado, setClientePersonalizado] = useState("");
  const [recomendacion, setRecomendacion] = useState(null);

  // Cargar promociones, clientes y promociones asignadas.
  useEffect(() => {
    let vigente = true;

    Promise.all([
      api("/promociones"),
      api("/clientes"),
      api("/clientes-promociones")
    ])
      .then(([resultadoPromociones, resultadoClientes, resultadoAsignaciones]) => {
        if (!vigente) {
          return;
        }

        setPromociones(
          Array.isArray(resultadoPromociones.data)
            ? resultadoPromociones.data
            : []
        );

        setClientes(
          Array.isArray(resultadoClientes.data)
            ? resultadoClientes.data
            : []
        );

        setAsignaciones(
          Array.isArray(resultadoAsignaciones.data)
            ? resultadoAsignaciones.data
            : []
        );
      })
      .catch((error) => {
        if (vigente) {
          setError(error.message);
        }
      })
      .finally(() => {
        if (vigente) {
          setCargando(false);
        }
      });

    return () => {
      vigente = false;
    };
  }, []);

  // Actualizar los datos después de registrar, editar, asignar o canjear.
  const actualizarDatos = async () => {
    const [
      resultadoPromociones,
      resultadoClientes,
      resultadoAsignaciones
    ] = await Promise.all([
      api("/promociones"),
      api("/clientes"),
      api("/clientes-promociones")
    ]);

    setPromociones(
      Array.isArray(resultadoPromociones.data)
        ? resultadoPromociones.data
        : []
    );

    setClientes(
      Array.isArray(resultadoClientes.data)
        ? resultadoClientes.data
        : []
    );

    setAsignaciones(
      Array.isArray(resultadoAsignaciones.data)
        ? resultadoAsignaciones.data
        : []
    );
  };

  const cambiarCampo = (evento) => {
    const { name, value } = evento.target;

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value
    }));
  };

  const cambiarAsignacion = (evento) => {
    const { name, value } = evento.target;

    setAsignacion((anterior) => ({
      ...anterior,
      [name]: value
    }));
  };

  const registrarPromocion = async (evento) => {
    evento.preventDefault();
    setError("");
    setMensaje("");

    if (!formulario.nombre.trim()) {
      setError("Ingrese el nombre de la promoción");
      return;
    }

    if (!formulario.fecha_inicio || !formulario.fecha_fin) {
      setError("Seleccione las fechas de inicio y fin");
      return;
    }

    if (formulario.fecha_fin < formulario.fecha_inicio) {
      setError("La fecha final no puede ser anterior a la inicial");
      return;
    }

    setGuardando(true);

    try {
      if (editando) {
        await api(
          `/promociones/${editando}`,
          "PUT",
          {
            ...formulario,
            nombre: formulario.nombre.trim(),
            descripcion: formulario.descripcion.trim()
          }
        );

        setMensaje("Promoción actualizada correctamente");
      } else {
        await api(
          "/promociones",
          "POST",
          {
            ...formulario,
            nombre: formulario.nombre.trim(),
            descripcion: formulario.descripcion.trim()
          }
        );

        setMensaje("Promoción registrada correctamente");
      }

      setFormulario(formularioInicial);
      setEditando(null);

      await actualizarDatos();

    } catch (error) {
      setError(error.message);
    } finally {
      setGuardando(false);
    }
  };

  const seleccionarEdicion = (promocion) => {
    setFormulario({
      nombre: promocion.nombre || "",
      descripcion: promocion.descripcion || "",
      fecha_inicio: formatearFecha(promocion.fecha_inicio),
      fecha_fin: formatearFecha(promocion.fecha_fin),
      estado: promocion.estado || "activa"
    });

    setEditando(promocion.id_promocion);
    setError("");
    setMensaje("");
  };

  const cancelarEdicion = () => {
    setFormulario(formularioInicial);
    setEditando(null);
    setError("");
    setMensaje("");
  };

  const asignarPromocion = async (evento) => {
    evento.preventDefault();
    setError("");
    setMensaje("");

    if (!asignacion.id_cliente || !asignacion.id_promocion) {
      setError("Seleccione un cliente y una promoción");
      return;
    }

    setGuardando(true);

    try {
      await api(
        "/clientes-promociones",
        "POST",
        {
          id_cliente: Number(asignacion.id_cliente),
          id_promocion: Number(asignacion.id_promocion)
        }
      );

      setMensaje("Promoción asignada correctamente");
      setAsignacion(asignacionInicial);

      await actualizarDatos();

    } catch (error) {
      setError(error.message);
    } finally {
      setGuardando(false);
    }
  };

  const canjearPromocion = async (id) => {
    const confirmar = window.confirm(
      "¿Desea registrar el canje de esta promoción?"
    );

    if (!confirmar) {
      return;
    }

    setError("");
    setMensaje("");

    try {
      const resultado = await api(
        `/clientes-promociones/${id}/canjear`,
        "PUT"
      );

      setMensaje(resultado.mensaje || "Promoción canjeada correctamente");
      await actualizarDatos();

    } catch (error) {
      setError(error.message);
    }
  };

  const consultarBeneficio = async (evento) => {
    evento.preventDefault();
    setError("");
    setMensaje("");
    setRecomendacion(null);

    if (!clientePersonalizado) {
      setError("Seleccione un cliente para consultar su beneficio");
      return;
    }

    setConsultando(true);

    try {
      const resultado = await api(
        `/promociones/personalizadas/${clientePersonalizado}`
      );

      setRecomendacion(resultado);

    } catch (error) {
      setError(error.message);
    } finally {
      setConsultando(false);
    }
  };

  const clientesActivos = clientes.filter(
    (cliente) => cliente.estado === "activo"
  );

  const fechaHoy = obtenerFechaActual();

  const promocionesDisponibles = promociones.filter(
    (promocion) =>
      promocion.estado === "activa" &&
      formatearFecha(promocion.fecha_fin) >= fechaHoy
  );

  const promocionesActivas = promociones.filter(
    (promocion) => promocion.estado === "activa"
  ).length;

  const promocionesAsignadas = asignaciones.filter(
    (item) => item.estado === "asignada"
  ).length;

  const promocionesCanjeadas = asignaciones.filter(
    (item) => item.estado === "canjeada"
  ).length;

  return (
    <main className="promociones-contenido">

      <div className="promociones-encabezado">
        <span>PANEL DE GESTIÓN</span>
        <h2>Promociones</h2>
        <p>
          Registra promociones, asígnalas a clientes y controla sus canjes.
        </p>
      </div>

      {error && (
        <p className="promociones-mensaje promociones-error">
          {error}
        </p>
      )}

      {mensaje && (
        <p className="promociones-mensaje promociones-exito">
          {mensaje}
        </p>
      )}

      <div className="promociones-resumen">

        <article className="promociones-indicador">
          <span>Total de promociones</span>
          <strong>{cargando ? "..." : promociones.length}</strong>
        </article>

        <article className="promociones-indicador">
          <span>Promociones activas</span>
          <strong>{cargando ? "..." : promocionesActivas}</strong>
        </article>

        <article className="promociones-indicador">
          <span>Asignadas pendientes</span>
          <strong>{cargando ? "..." : promocionesAsignadas}</strong>
        </article>

        <article className="promociones-indicador">
          <span>Promociones canjeadas</span>
          <strong>{cargando ? "..." : promocionesCanjeadas}</strong>
        </article>

      </div>

      <section className="promociones-panel">

        <div className="promociones-titulo-seccion">
          <div>
            <span>ADMINISTRACIÓN</span>
            <h3>{editando ? "Actualizar promoción" : "Registrar promoción"}</h3>
          </div>
        </div>

        <form
          className="promociones-formulario"
          onSubmit={registrarPromocion}
        >

          <label className="promociones-campo">
            Nombre de la promoción
            <input
              type="text"
              name="nombre"
              placeholder="Ej. Beneficio de bienvenida"
              value={formulario.nombre}
              onChange={cambiarCampo}
              maxLength={100}
              required
            />
          </label>

          <label className="promociones-campo">
            Descripción
            <textarea
              name="descripcion"
              placeholder="Describe el beneficio de la promoción"
              value={formulario.descripcion}
              onChange={cambiarCampo}
              rows="3"
            />
          </label>

          <label className="promociones-campo">
            Fecha de inicio
            <input
              type="date"
              name="fecha_inicio"
              value={formulario.fecha_inicio}
              onChange={cambiarCampo}
              required
            />
          </label>

          <label className="promociones-campo">
            Fecha de fin
            <input
              type="date"
              name="fecha_fin"
              value={formulario.fecha_fin}
              onChange={cambiarCampo}
              min={formulario.fecha_inicio || undefined}
              required
            />
          </label>

          <label className="promociones-campo">
            Estado
            <select
              name="estado"
              value={formulario.estado}
              onChange={cambiarCampo}
            >
              <option value="activa">Activa</option>
              <option value="inactiva">Inactiva</option>
            </select>
          </label>

          <div className="promociones-acciones">
            <button
              type="submit"
              className="promociones-boton principal"
              disabled={guardando}
            >
              {guardando
                ? "Guardando..."
                : editando
                  ? "Actualizar promoción"
                  : "Registrar promoción"}
            </button>

            {editando && (
              <button
                type="button"
                className="promociones-boton secundario"
                onClick={cancelarEdicion}
              >
                Cancelar edición
              </button>
            )}
          </div>

        </form>

      </section>

      <section className="promociones-panel">

        <div className="promociones-titulo-seccion">
          <div>
            <span>LISTADO</span>
            <h3>Promociones registradas</h3>
          </div>
        </div>

        {cargando ? (
          <p className="promociones-vacio">Cargando promociones...</p>
        ) : promociones.length === 0 ? (
          <p className="promociones-vacio">
            Todavía no hay promociones registradas.
          </p>
        ) : (
          <div className="promociones-tabla-contenedor">
            <table className="promociones-tabla">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Promoción</th>
                  <th>Descripción</th>
                  <th>Inicio</th>
                  <th>Fin</th>
                  <th>Estado</th>
                  <th>Acción</th>
                </tr>
              </thead>

              <tbody>
                {promociones.map((promocion) => (
                  <tr key={promocion.id_promocion}>
                    <td>{promocion.id_promocion}</td>
                    <td>{promocion.nombre}</td>
                    <td>{promocion.descripcion || "—"}</td>
                    <td>{formatearFecha(promocion.fecha_inicio)}</td>
                    <td>{formatearFecha(promocion.fecha_fin)}</td>
                    <td>
                      <span className={`promociones-estado ${promocion.estado}`}>
                        {promocion.estado}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="promociones-boton secundario"
                        onClick={() => seleccionarEdicion(promocion)}
                      >
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </section>

      <section className="promociones-panel">

        <div className="promociones-titulo-seccion">
          <div>
            <span>ASIGNACIÓN</span>
            <h3>Asignar promoción a un cliente</h3>
          </div>
        </div>

        <form
          className="promociones-formulario"
          onSubmit={asignarPromocion}
        >

          <label className="promociones-campo">
            Cliente
            <select
              name="id_cliente"
              value={asignacion.id_cliente}
              onChange={cambiarAsignacion}
              required
            >
              <option value="">Seleccione un cliente</option>

              {clientesActivos.map((cliente) => (
                <option
                  key={cliente.id_cliente}
                  value={cliente.id_cliente}
                >
                  {cliente.nombres} {cliente.apellidos} - DNI: {cliente.dni}
                </option>
              ))}
            </select>
          </label>

          <label className="promociones-campo">
            Promoción disponible
            <select
              name="id_promocion"
              value={asignacion.id_promocion}
              onChange={cambiarAsignacion}
              required
            >
              <option value="">Seleccione una promoción</option>

              {promocionesDisponibles.map((promocion) => (
                <option
                  key={promocion.id_promocion}
                  value={promocion.id_promocion}
                >
                  {promocion.nombre}
                </option>
              ))}
            </select>
          </label>

          <div className="promociones-acciones">
            <button
              type="submit"
              className="promociones-boton principal"
              disabled={guardando}
            >
              {guardando ? "Procesando..." : "Asignar promoción"}
            </button>
          </div>

        </form>

      </section>

      <section className="promociones-panel">

        <div className="promociones-titulo-seccion">
          <div>
            <span>CONTROL DE CANJES</span>
            <h3>Promociones asignadas</h3>
          </div>
        </div>

        {asignaciones.length === 0 ? (
          <p className="promociones-vacio">
            Todavía no hay promociones asignadas a clientes.
          </p>
        ) : (
          <div className="promociones-tabla-contenedor">
            <table className="promociones-tabla">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Promoción</th>
                  <th>Fecha de asignación</th>
                  <th>Fecha de canje</th>
                  <th>Estado</th>
                  <th>Acción</th>
                </tr>
              </thead>

              <tbody>
                {asignaciones.map((item) => (
                  <tr key={item.id_cliente_promocion}>
                    <td>{item.nombres} {item.apellidos}</td>
                    <td>{item.promocion}</td>
                    <td>{formatearFecha(item.fecha_asignacion)}</td>
                    <td>{formatearFecha(item.fecha_canje)}</td>
                    <td>
                      <span className={`promociones-estado ${item.estado}`}>
                        {item.estado}
                      </span>
                    </td>
                    <td>
                      {item.estado === "asignada" ? (
                        <button
                          type="button"
                          className="promociones-boton principal"
                          onClick={() => canjearPromocion(item.id_cliente_promocion)}
                        >
                          Canjear
                        </button>
                      ) : (
                        <span className="promociones-sin-accion">
                          Canje registrado
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </section>

      <section className="promociones-panel">

        <div className="promociones-titulo-seccion">
          <div>
            <span>BENEFICIOS PERSONALIZADOS</span>
            <h3>Consultar beneficio de un cliente</h3>
          </div>
        </div>

        <form
          className="promociones-consulta"
          onSubmit={consultarBeneficio}
        >
          <label className="promociones-campo">
            Seleccione un cliente activo
            <select
              value={clientePersonalizado}
              onChange={(evento) => setClientePersonalizado(evento.target.value)}
              required
            >
              <option value="">Seleccione un cliente</option>

              {clientesActivos.map((cliente) => (
                <option
                  key={cliente.id_cliente}
                  value={cliente.id_cliente}
                >
                  {cliente.nombres} {cliente.apellidos} - DNI: {cliente.dni}
                </option>
              ))}
            </select>
          </label>

          <button
            type="submit"
            className="promociones-boton principal"
            disabled={consultando}
          >
            {consultando ? "Consultando..." : "Consultar beneficio"}
          </button>
        </form>

        {recomendacion && (
          <div className="promociones-recomendacion">
            <h4>{recomendacion.recomendacion.nombre}</h4>
            <p>{recomendacion.recomendacion.descripcion}</p>

            <div className="promociones-datos-cliente">
              <span>
                Cliente: {recomendacion.cliente.nombres}{" "}
                {recomendacion.cliente.apellidos}
              </span>
              <span>
                Preferencia: {recomendacion.cliente.preferencia || "No registrada"}
              </span>
              <span>
                Visitas registradas: {recomendacion.cliente.total_visitas}
              </span>
            </div>
          </div>
        )}

      </section>

    </main>
  );
}

export default Promociones;
