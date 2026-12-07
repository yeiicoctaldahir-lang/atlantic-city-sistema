function Dashboard({ clientes = [], cargando = false, error = "" }) {
    const activos = clientes.filter(
        (cliente) => cliente.estado === "activo"
    ).length;

    const inactivos = clientes.filter(
        (cliente) => cliente.estado === "inactivo"
    ).length;

    return (
        <main className="dashboard-contenido">

            <div className="dashboard-bienvenida">
                <span>PANEL PRINCIPAL</span>
                <h2>Resumen general</h2>
                <p>
                    Bienvenido al sistema de gestión de Atlantic City.
                </p>
            </div>

            {error && (
                <p className="mensaje-error">{error}</p>
            )}

            <div className="dashboard-tarjetas">

                <article className="tarjeta-indicador">
                    <span>Total de clientes</span>
                    <strong>
                        {cargando && clientes.length === 0 ? "..." : clientes.length}
                    </strong>
                    <small>Clientes registrados</small>
                </article>

                <article className="tarjeta-indicador">
                    <span>Clientes activos</span>
                    <strong>
                        {cargando && clientes.length === 0 ? "..." : activos}
                    </strong>
                    <small>Clientes habilitados</small>
                </article>

                <article className="tarjeta-indicador">
                    <span>Clientes inactivos</span>
                    <strong>
                        {cargando && clientes.length === 0 ? "..." : inactivos}
                    </strong>
                    <small>Clientes deshabilitados</small>
                </article>

            </div>

            <section className="dashboard-panel">
                <h3>Actividad del sistema</h3>
                <p>
                    Desde este panel podrás consultar y administrar
                    la información de los clientes, promociones,
                    visitas e incidencias.
                </p>
            </section>

        </main>
    );
}

export default Dashboard;
