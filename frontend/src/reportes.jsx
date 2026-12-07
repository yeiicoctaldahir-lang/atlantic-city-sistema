import { useEffect, useState } from "react";
import { api } from "./api";

function mostrarValor(valor) {
  if (valor === null || valor === undefined || valor === "") {
    return "—";
  }

  if (typeof valor === "object") {
    return JSON.stringify(valor);
  }

  return String(valor);
}

function ContenidoReporte({ datos }) {
  let filas = null;

  if (Array.isArray(datos)) {
    filas = datos;
  } else if (datos && typeof datos === "object") {
    filas = Object.values(datos).find(
      (valor) => Array.isArray(valor)
    ) || null;
  }

  if (filas !== null) {
    if (filas.length === 0) {
      return <p>No hay registros para mostrar.</p>;
    }

    const columnas = Object.keys(filas[0] || {});

    return (
      <table border="1" cellPadding="10">
        <thead>
          <tr>
            {columnas.map((columna) => (
              <th key={columna}>{columna}</th>
            ))}
          </tr>
        </thead>

        <tbody>
          {filas.map((fila, indice) => (
            <tr key={indice}>
              {columnas.map((columna) => (
                <td key={columna}>
                  {mostrarValor(fila[columna])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  if (datos && typeof datos === "object") {
    return (
      <div>
        {Object.entries(datos).map(([campo, valor]) => (
          <p key={campo}>
            <strong>{campo.replace(/_/g, " ")}:</strong>{" "}
            {mostrarValor(valor)}
          </p>
        ))}
      </div>
    );
  }

  return <p>No hay información disponible.</p>;
}

function Reportes() {
  const [datosClientes, setDatosClientes] = useState(null);
  const [datosPromociones, setDatosPromociones] = useState(null);
  const [errorClientes, setErrorClientes] = useState("");
  const [errorPromociones, setErrorPromociones] = useState("");
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let vigente = true;

    Promise.allSettled([
      api("/reportes/clientes"),
      api("/reportes/promociones")
    ]).then((resultados) => {
      if (!vigente) return;

      if (resultados[0].status === "fulfilled") {
        setDatosClientes(resultados[0].value.data);
      } else {
        setErrorClientes(resultados[0].reason.message);
      }

      if (resultados[1].status === "fulfilled") {
        setDatosPromociones(resultados[1].value.data);
      } else {
        setErrorPromociones(resultados[1].reason.message);
      }

      setCargando(false);
    });

    return () => {
      vigente = false;
    };
  }, []);

  return (
    <section>
      <h2>Reportes del sistema</h2>

      <p>Resumen de clientes y promociones de Atlantic City.</p>

      {cargando && <p>Cargando reportes...</p>}

      <h3>Reporte de clientes</h3>

      {errorClientes ? (
        <p className="mensaje-error">{errorClientes}</p>
      ) : (
        <ContenidoReporte datos={datosClientes} />
      )}

      <h3>Reporte de promociones</h3>

      {errorPromociones ? (
        <p className="mensaje-error">{errorPromociones}</p>
      ) : (
        <ContenidoReporte datos={datosPromociones} />
      )}
    </section>
  );
}

export default Reportes;