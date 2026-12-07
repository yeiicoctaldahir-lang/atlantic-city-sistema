const API = "http://localhost:3000/api";

// Guardar sesión
export function guardarSesion(datos) {
    sessionStorage.setItem("token", datos.token);
    sessionStorage.setItem("usuario", JSON.stringify(datos.usuario));
}

// Obtener usuario
export function obtenerUsuario() {
    return JSON.parse(sessionStorage.getItem("usuario") || "null");
}

// Cerrar sesión
export function cerrarSesion() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("usuario");
}

// Conexión con el backend
export async function api(ruta, metodo = "GET", datos = null) {
    const token = sessionStorage.getItem("token");

    const headers = {
        "Content-Type": "application/json"
    };

    if (token && ruta !== "/login") {
        headers.Authorization = `Bearer ${token}`;
    }

    const opciones = {
        method: metodo,
        headers,
        cache: "no-store"
    };

    if (datos !== null) {
        opciones.body = JSON.stringify(datos);
    }

    const respuesta = await fetch(`${API}${ruta}`, opciones);
    const resultado = await respuesta.json();

    if (respuesta.status === 401 && ruta !== "/login") {
        cerrarSesion();

        window.dispatchEvent(new Event("sesion-vencida"));

        throw new Error("Tu sesión ha expirado. Vuelve a iniciar sesión");
    }

    if (!respuesta.ok || !resultado.ok) {
        throw new Error(resultado.mensaje || "Error en la solicitud");
    }

    return resultado;
}
