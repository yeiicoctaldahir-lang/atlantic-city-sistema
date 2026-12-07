import { useState } from "react";
import { api, guardarSesion } from "./api";

function Login({ onLogin, aviso = "" }) {
    const [correo, setCorreo] = useState("");
    const [contrasena, setContrasena] = useState("");
    const [mostrar, setMostrar] = useState(false);
    const [error, setError] = useState("");
    const [cargando, setCargando] = useState(false);
    const iniciarSesion = async (evento) => {
        evento.preventDefault();
        setError("");
        setCargando(true);

        try {
            const resultado = await api("/login", "POST", {
                correo: correo.trim(),
                contrasena
            });

            guardarSesion(resultado);
            onLogin(resultado.usuario);

        } catch (error) {
            setError(error.message);
        } finally {
            setCargando(false);
        }
    };

    return (
        <div className="login-fondo">
            <div className="login-tarjeta">

                <h1>ATLANTIC CITY</h1>
                <p>Casino & Sports</p>

                <h2>Bienvenido</h2>
                <p>Sistema de gestión de clientes</p>

                {aviso && (
                    <p className="login-error" role="alert">
                        {aviso}
                    </p>
                )}

                <form onSubmit={iniciarSesion}>

                    <label htmlFor="correo">Correo electrónico</label>
                    <input
                        id="correo"
                        type="email"
                        placeholder="Ingrese su correo"
                        value={correo}
                        onChange={(e) => setCorreo(e.target.value)}
                        required
                    />

                    <label htmlFor="contrasena">Contraseña</label>

                    <div className="campo-contrasena">
                        <input
                            id="contrasena"
                            type={mostrar ? "text" : "password"}
                            placeholder="Ingrese su contraseña"
                            value={contrasena}
                            onChange={(e) => setContrasena(e.target.value)}
                            required
                        />

                        <button
                            type="button"
                            onClick={() => setMostrar(!mostrar)}
                        >
                            {mostrar ? "Ocultar" : "Mostrar"}
                        </button>
                    </div>

                    {error && (
                        <p className="login-error" role="alert">{error}</p>
                    )}

                    <button
                        className="btn-login"
                        type="submit"
                        disabled={cargando}
                    >
                        {cargando ? "Ingresando..." : "Iniciar sesión"}
                    </button>

                </form>

                <footer>Atlantic City | Sistema de gestión</footer>

            </div>
        </div>
    );
}

export default Login;