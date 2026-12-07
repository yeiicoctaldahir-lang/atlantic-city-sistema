import { useCallback, useEffect, useState } from "react";
import { api, obtenerUsuario, cerrarSesion } from "./api";
import Login from "./login";
import "./App.css";
import Dashboard from "./dashboard";
import Promociones from "./promociones";
import Reportes from "./reportes";

const formularioInicial = {
  dni: "",
  nombres: "",
  apellidos: "",
  telefono: "",
  correo: "",
  id_preferencia: ""
};

function App() {
  const [usuario, setUsuario] = useState(obtenerUsuario);
  const [aviso, setAviso] = useState("");
  const [vista, setVista] = useState("dashboard");

  // La lista de clientes se conserva en App al cambiar de pantalla.
  const [clientes, setClientes] = useState([]);
  const [cargandoClientes, setCargandoClientes] = useState(false);
  const [errorClientes, setErrorClientes] = useState("");

  // Detectar cuando la sesión haya vencido.
  useEffect(() => {
    const sesionVencida = () => {
      setUsuario(null);
      setAviso("Tu sesión ha expirado. Vuelve a iniciar sesión.");
      setVista("dashboard");

      // Limpiar los datos cuando vence la sesión.
      setClientes([]);
      setCargandoClientes(false);
      setErrorClientes("");
    };

    window.addEventListener("sesion-vencida", sesionVencida);

    return () => {
      window.removeEventListener("sesion-vencida", sesionVencida);
    };
  }, []);

  // Función compartida para cargar los clientes.
  const cargarClientes = useCallback(async () => {
    if (!usuario) {
      return false;
    }

    setCargandoClientes(true);
    setErrorClientes("");

    try {
      const resultado = await api("/clientes");

      const listaClientes = Array.isArray(resultado.data)
        ? resultado.data
        : [];

      setClientes(listaClientes);
      return true;

    } catch (error) {
      setErrorClientes(error.message);
      return false;

    } finally {
      setCargandoClientes(false);
    }
  }, [usuario]);
  // Cargar clientes cuando exista una sesión activa.
  useEffect(() => {
    if (!usuario) return;

    let vigente = true;

    api("/clientes")
      .then((resultado) => {
        if (!vigente) return;

        const listaClientes = Array.isArray(resultado.data)
          ? resultado.data
          : [];

        setClientes(listaClientes);
        setErrorClientes("");
      })
      .catch((error) => {
        if (vigente) {
          setErrorClientes(error.message);
        }
      })
      .finally(() => {
        if (vigente) {
          setCargandoClientes(false);
        }
      });

    return () => {
      vigente = false;
    };
  }, [usuario]);
  // Cerrar sesión y limpiar los datos.
  const salir = () => {
    cerrarSesion();
    setUsuario(null);
    setAviso("");
    setVista("dashboard");

    setClientes([]);
    setCargandoClientes(false);
    setErrorClientes("");
  };
  const iniciarSesion = (usuarioIngresado) => {
    setUsuario(usuarioIngresado);
    setAviso("");
    setVista("dashboard");
  };

  if (!usuario) {
    return (
      <Login
        onLogin={iniciarSesion}
        aviso={aviso}
      />
    );
  }

  return (
    <div className="app-layout">

      <aside className="menu-lateral">

        <div className="menu-marca">
          <h1>ATLANTIC CITY</h1>
          <span>CASINO & SPORTS</span>
        </div>

        <nav className="menu-navegacion">

          <button
            className={`menu-opcion ${vista === "dashboard" ? "activa" : ""}`}
            onClick={() => setVista("dashboard")}
          >
            <span>▦</span> Dashboard
          </button>

          <button
            className={`menu-opcion ${vista === "clientes" ? "activa" : ""}`}
            onClick={() => setVista("clientes")}
          >
            <span>♙</span> Clientes
          </button>

          <button
            className={`menu-opcion ${vista === "promociones" ? "activa" : ""}`}
            onClick={() => setVista("promociones")}
          >
            <span>✦</span> Promociones
          </button>
          <button
            className={`menu-opcion ${vista === "reportes" ? "activa" : ""}`}
            onClick={() => setVista("reportes")}
          >
            <span>▤</span>Reportes
          </button>

        </nav>

        <div className="menu-pie">
          Sistema de gestión
          <small>Atlantic City</small>
        </div>

      </aside>

      <div className="app-principal">

        <header className="barra-superior">

          <div className="titulo-pagina">
            <span>ATLANTIC CITY / SISTEMA</span>
            <h2>
              {vista === "dashboard"
                ? "Dashboard"
                : vista === "clientes"
                  ? "Clientes"
                  : vista === "promociones"
                    ? "Promociones"
                    : "Reportes del sistema"}
            </h2>
          </div>

          <div className="usuario-sesion">

            <div className="usuario-datos">
              <strong>{usuario.nombre || "Administrador"}</strong>
              <small>{usuario.rol || "administrador"}</small>
            </div>

            <button onClick={salir}>
              Cerrar sesión
            </button>

          </div>

        </header>

        <main className="contenido-principal">

          {vista === "dashboard" && (
            <Dashboard
              clientes={clientes}
              cargando={cargandoClientes}
              error={errorClientes}
            />
          )}

          {vista === "clientes" && (
            <div className="contenedor">
              <Clientes
                clientes={clientes}
                cargarClientes={cargarClientes}
                errorClientes={errorClientes}
              />
            </div>
          )}

          <div
            className="contenedor"
            style={{
              display: vista === "promociones" ? "block" : "none"
            }}
          >
            <Promociones />
          </div>

          {vista === "reportes" && (
            <div className="contenedor">
              <Reportes />
            </div>
          )}

        </main>

      </div>

    </div >
  );
}

function Clientes({ clientes, cargarClientes, errorClientes }) {
  const [preferencias, setPreferencias] = useState([]);
  const [seleccionado, setSeleccionado] = useState(null);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [guardando, setGuardando] = useState(false);

  const [formulario, setFormulario] = useState(formularioInicial);

  useEffect(() => {
    api("/preferencias")
      .then((resultadoPreferencias) => {
        setPreferencias(resultadoPreferencias.data);
      })
      .catch((error) => setError(error.message));
  }, []);

  const cambiarCampo = (evento) => {
    const { name, value } = evento.target;

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value
    }));
  };

  const registrarCliente = async (evento) => {
    evento.preventDefault();
    setError("");
    setMensaje("");

    if (!/^\d{8}$/.test(formulario.dni)) {
      setError("El DNI debe tener exactamente 8 números");
      return;
    }

    const soloLetras = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s]+$/;

    if (
      !soloLetras.test(formulario.nombres.trim()) ||
      !soloLetras.test(formulario.apellidos.trim())
    ) {
      setError("Los nombres y apellidos deben contener solo letras");
      return;
    }

    if (
      formulario.telefono &&
      !/^9\d{8}$/.test(formulario.telefono)
    ) {
      setError("El celular debe tener 9 números y comenzar con 9");
      return;
    }

    setGuardando(true);

    try {
      await api("/clientes", "POST", {
        ...formulario,
        nombres: formulario.nombres.trim(),
        apellidos: formulario.apellidos.trim(),
        correo: formulario.correo.trim(),
        id_preferencia: formulario.id_preferencia || null
      });

      setMensaje("Cliente registrado correctamente");
      setFormulario(formularioInicial);
      setSeleccionado(null);

      await cargarClientes();

    } catch (error) {
      setError(error.message);

    } finally {
      setGuardando(false);
    }
  };

  const errorVisible = error || errorClientes;

  return (
    <section>

      <h2>Sistema de gestión de clientes</h2>
      <h3>Registrar nuevo cliente</h3>

      <form onSubmit={registrarCliente}>

        <p>
          <input
            name="dni"
            placeholder="DNI (8 números)"
            value={formulario.dni}
            onChange={cambiarCampo}
            maxLength={8}
            required
          />
        </p>

        <p>
          <input
            name="nombres"
            placeholder="Nombres"
            value={formulario.nombres}
            onChange={cambiarCampo}
            required
          />
        </p>

        <p>
          <input
            name="apellidos"
            placeholder="Apellidos"
            value={formulario.apellidos}
            onChange={cambiarCampo}
            required
          />
        </p>

        <p>
          <input
            name="telefono"
            placeholder="Celular (9 números)"
            value={formulario.telefono}
            onChange={cambiarCampo}
            maxLength={9}
          />
        </p>

        <p>
          <input
            type="email"
            name="correo"
            placeholder="Correo electrónico"
            value={formulario.correo}
            onChange={cambiarCampo}
          />
        </p>

        <p>
          <select
            name="id_preferencia"
            value={formulario.id_preferencia}
            onChange={cambiarCampo}
          >
            <option value="">Seleccione una preferencia</option>

            {preferencias.map((preferencia) => (
              <option
                key={preferencia.id_preferencia}
                value={preferencia.id_preferencia}
              >
                {preferencia.nombre}
              </option>
            ))}
          </select>
        </p>

        <button type="submit" disabled={guardando}>
          {guardando ? "Guardando..." : "Registrar cliente"}
        </button>

      </form>

      {errorVisible && (
        <p className="mensaje-error">{errorVisible}</p>
      )}

      {mensaje && (
        <p style={{ color: "green" }}>{mensaje}</p>
      )}

      <h3>Listado de clientes ({clientes.length})</h3>

      <table border="1" cellPadding="10">

        <thead>
          <tr>
            <th>ID</th>
            <th>Nombres</th>
            <th>Apellidos</th>
            <th>Correo</th>
            <th>Estado</th>
            <th>Acción</th>
          </tr>
        </thead>

        <tbody>
          {clientes.map((cliente) => (
            <tr key={cliente.id_cliente}>
              <td>{cliente.id_cliente}</td>
              <td>{cliente.nombres}</td>
              <td>{cliente.apellidos}</td>
              <td>{cliente.correo}</td>
              <td>
                <span className={`estado-cliente ${cliente.estado}`}>
                  {cliente.estado}
                </span>
              </td>
              <td>
                <button onClick={() => setSeleccionado(cliente)}>
                  Ver detalle
                </button>
              </td>
            </tr>
          ))}
        </tbody>

      </table>

      {seleccionado && (
        <div className="detalle">

          <h3>Detalle del cliente</h3>

          <p><b>DNI:</b> {seleccionado.dni}</p>
          <p><b>Nombres:</b> {seleccionado.nombres}</p>
          <p><b>Apellidos:</b> {seleccionado.apellidos}</p>
          <p><b>Teléfono:</b> {seleccionado.telefono || "No registrado"}</p>
          <p><b>Correo:</b> {seleccionado.correo || "No registrado"}</p>
          <p><b>Estado:</b> {seleccionado.estado}</p>

          <button onClick={() => setSeleccionado(null)}>
            Cerrar detalle
          </button>

        </div>
      )}

    </section>
  );
}

export default App;