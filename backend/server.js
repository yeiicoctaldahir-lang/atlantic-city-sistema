const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Protección de endpoints mediante JWT
app.use('/api', (req, res, next) => {

    if (req.path === '/login' && req.method === 'POST') {
        return next();
    }

    const autorizacion = req.headers.authorization;

    if (!autorizacion || !autorizacion.startsWith('Bearer ')) {
        return res.status(401).json({
            ok: false,
            mensaje: 'Debe iniciar sesión'
        });
    }

    const token = autorizacion.split(' ')[1];

    try {
        req.usuario = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ['HS256'] }
        );

        next();

    } catch (error) {
        return res.status(401).json({
            ok: false,
            mensaje: 'Token inválido o vencido'
        });
    }
});

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

app.get('/', (req, res) => {
    res.json({
        mensaje: 'Backend Atlantic City funcionando'
    });
});

app.get('/api/clientes', async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT * FROM cliente'
        );

        res.json({
            ok: true,
            total: rows.length,
            data: rows
        });
    } catch (error) {
        console.error('Error al obtener clientes:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al consultar clientes'
        });
    }
});

app.get('/api/preferencias', async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT * FROM preferencia'
        );

        res.json({
            ok: true,
            total: rows.length,
            data: rows
        });

    } catch (error) {
        console.error('Error al obtener preferencias:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al consultar preferencias'
        });
    }
});
app.post('/api/clientes', async (req, res) => {
  try {
    const { dni, nombres, apellidos, telefono, correo, id_preferencia } = req.body;

    if (!/^\d{8}$/.test(String(dni || ''))) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El DNI debe tener 8 números'
      });
    }

    if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s]+$/.test(nombres || '') ||
        !/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s]+$/.test(apellidos || '')) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Los nombres y apellidos deben contener solo letras'
      });
    }

    if (telefono && !/^9\d{8}$/.test(String(telefono))) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El celular debe tener 9 dígitos y comenzar con 9'
      });
    }

    if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Ingrese un correo válido'
      });
    }

    const [resultado] = await pool.query(
  `INSERT INTO cliente
   (dni, nombres, apellidos, telefono, correo, estado, id_preferencia)
   VALUES (?, ?, ?, ?, ?, 'activo', ?)`,
  [
    dni,
    nombres.trim(),
    apellidos.trim(),
    telefono || null,
    correo || null,
    id_preferencia || null
  ]
);

    res.status(201).json({
      ok: true,
      mensaje: 'Cliente registrado correctamente',
      id_cliente: resultado.insertId
    });

  } catch (error) {
    console.error('Error al registrar cliente:', error.message);

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        ok: false,
        mensaje: 'El DNI ya está registrado'
      });
    }

    res.status(500).json({
      ok: false,
      mensaje: 'Error al registrar cliente'
    });
  }
});
app.get('/api/clientes/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const [rows] = await pool.query(
            'SELECT * FROM cliente WHERE id_cliente = ?',
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Cliente no encontrado'
            });
        }

        res.json({
            ok: true,
            data: rows[0]
        });

    } catch (error) {
        console.error('Error al obtener cliente:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al consultar cliente'
        });
    }
});
app.put('/api/clientes/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { dni, nombres, apellidos, telefono, correo, id_preferencia } = req.body;

        if (!/^\d{8}$/.test(String(dni || ''))) {
            return res.status(400).json({
                ok: false,
                mensaje: 'El DNI debe tener 8 números'
            });
        }

        if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s]+$/.test(nombres || '') ||
            !/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s]+$/.test(apellidos || '')) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Los nombres y apellidos deben contener solo letras'
            });
        }

        if (telefono && !/^9\d{8}$/.test(String(telefono))) {
            return res.status(400).json({
                ok: false,
                mensaje: 'El celular debe tener 9 dígitos y comenzar con 9'
            });
        }

        if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Ingrese un correo válido'
            });
        }

        const [resultado] = await pool.query(
            `UPDATE cliente SET
            dni = ?, nombres = ?, apellidos = ?,
            telefono = ?, correo = ?, id_preferencia = ?
            WHERE id_cliente = ?`,
            [
                dni,
                nombres.trim(),
                apellidos.trim(),
                telefono || null,
                correo || null,
                id_preferencia || null,
                id
            ]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Cliente no encontrado'
            });
        }

        res.json({
            ok: true,
            mensaje: 'Cliente actualizado correctamente'
        });

    } catch (error) {
        console.error('Error al actualizar cliente:', error.message);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                ok: false,
                mensaje: 'El DNI ya está registrado'
            });
        }

        res.status(500).json({
            ok: false,
            mensaje: 'Error al actualizar cliente'
        });
    }
});
app.delete('/api/clientes/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const [resultado] = await pool.query(
            "UPDATE cliente SET estado = 'inactivo' WHERE id_cliente = ?",
            [id]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Cliente no encontrado'
            });
        }

        res.json({
            ok: true,
            mensaje: 'Cliente desactivado correctamente'
        });

    } catch (error) {
        console.error('Error al eliminar cliente:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al eliminar cliente'
        });
    }
});
app.get('/api/preferencias/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const [rows] = await pool.query(
            'SELECT * FROM preferencia WHERE id_preferencia = ?',
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Preferencia no encontrada'
            });
        }

        res.json({
            ok: true,
            data: rows[0]
        });

    } catch (error) {
        console.error('Error al obtener preferencia:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al consultar preferencia'
        });
    }
});
app.post('/api/preferencias', async (req, res) => {
    try {
        const { nombre } = req.body;

        if (typeof nombre !== 'string' ||
            !nombre.trim() || nombre.trim().length > 100) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Ingrese un nombre válido'
            });
        }

        const [resultado] = await pool.query(
            'INSERT INTO preferencia (nombre) VALUES (?)',
            [nombre.trim()]
        );

        res.status(201).json({
            ok: true,
            mensaje: 'Preferencia registrada correctamente',
            id_preferencia: resultado.insertId
        });

    } catch (error) {
        console.error('Error al registrar preferencia:', error.message);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                ok: false,
                mensaje: 'La preferencia ya está registrada'
            });
        }

        res.status(500).json({
            ok: false,
            mensaje: 'Error al registrar preferencia'
        });
    }
});
app.put('/api/preferencias/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre } = req.body;

        if (typeof nombre !== 'string' ||
            !nombre.trim() || nombre.trim().length > 100) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Ingrese un nombre válido'
            });
        }

        const [resultado] = await pool.query(
            'UPDATE preferencia SET nombre = ? WHERE id_preferencia = ?',
            [nombre.trim(), id]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Preferencia no encontrada'
            });
        }

        res.json({
            ok: true,
            mensaje: 'Preferencia actualizada correctamente'
        });

    } catch (error) {
        console.error('Error al actualizar preferencia:', error.message);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                ok: false,
                mensaje: 'La preferencia ya está registrada'
            });
        }

        res.status(500).json({
            ok: false,
            mensaje: 'Error al actualizar preferencia'
        });
    }
});
app.delete('/api/preferencias/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const [clientes] = await pool.query(
            'SELECT id_cliente FROM cliente WHERE id_preferencia = ?',
            [id]
        );

        if (clientes.length > 0) {
            return res.status(409).json({
                ok: false,
                mensaje: 'La preferencia está asignada a un cliente'
            });
        }

        const [resultado] = await pool.query(
            'DELETE FROM preferencia WHERE id_preferencia = ?',
            [id]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Preferencia no encontrada'
            });
        }

        res.json({
            ok: true,
            mensaje: 'Preferencia eliminada correctamente'
        });

    } catch (error) {
        console.error('Error al eliminar preferencia:', error.message);

        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                ok: false,
                mensaje: 'La preferencia está relacionada con otros registros'
            });
        }

        res.status(500).json({
            ok: false,
            mensaje: 'Error al eliminar preferencia'
        });
    }
});
app.get('/api/visitas', async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT v.*, c.nombres, c.apellidos
             FROM visita v
             INNER JOIN cliente c
             ON v.id_cliente = c.id_cliente
             ORDER BY v.fecha_visita DESC`
        );

        res.json({
            ok: true,
            total: rows.length,
            data: rows
        });

    } catch (error) {
        console.error('Error al obtener visitas:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al consultar visitas'
        });
    }
});
app.post('/api/visitas', async (req, res) => {
    try {
        const { id_cliente, gasto = 0 } = req.body;

        if (!/^[1-9]\d*$/.test(String(id_cliente))) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Seleccione un cliente válido'
            });
        }

        if (!/^\d{1,8}(\.\d{1,2})?$/.test(String(gasto))) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Ingrese un gasto válido'
            });
        }

        const [clientes] = await pool.query(
            "SELECT id_cliente FROM cliente WHERE id_cliente = ? AND estado = 'activo'",
            [id_cliente]
        );

        if (clientes.length === 0) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Cliente no encontrado o inactivo'
            });
        }

        const [resultado] = await pool.query(
            'INSERT INTO visita (id_cliente, gasto) VALUES (?, ?)',
            [id_cliente, gasto]
        );

        res.status(201).json({
            ok: true,
            mensaje: 'Visita registrada correctamente',
            id_visita: resultado.insertId
        });

    } catch (error) {
        console.error('Error al registrar visita:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al registrar visita'
        });
    }
});
// Validar datos de promociones
function validarPromocion(datos) {
    const { nombre, descripcion, fecha_inicio, fecha_fin, estado } = datos;

    if (typeof nombre !== 'string' ||
        !nombre.trim() || nombre.trim().length > 100) {
        return 'Ingrese un nombre válido';
    }

    if (descripcion != null && typeof descripcion !== 'string') {
        return 'Ingrese una descripción válida';
    }

    function fechaValida(fecha) {
        if (typeof fecha !== 'string' ||
            !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
            return false;
        }

        const valor = new Date(fecha + 'T00:00:00Z');

        return !isNaN(valor.getTime()) &&
            valor.toISOString().slice(0, 10) === fecha &&
            fecha >= '1000-01-01';
    }

    if (!fechaValida(fecha_inicio) || !fechaValida(fecha_fin)) {
        return 'Ingrese fechas válidas';
    }

    if (fecha_fin < fecha_inicio) {
        return 'La fecha final no puede ser anterior a la inicial';
    }

    if (!['activa', 'inactiva'].includes(estado)) {
        return 'Seleccione un estado válido';
    }

    return null;
}

// GET - Listar promociones
app.get('/api/promociones', async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT * FROM promocion'
        );

        res.json({
            ok: true,
            total: rows.length,
            data: rows
        });

    } catch (error) {
        console.error('Error al consultar promociones:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al consultar promociones'
        });
    }
});

// POST - Registrar promoción
app.post('/api/promociones', async (req, res) => {
    try {
        const {
            nombre, descripcion, fecha_inicio,
            fecha_fin, estado = 'activa'
        } = req.body || {};

        const mensaje = validarPromocion({
            nombre, descripcion, fecha_inicio, fecha_fin, estado
        });

        if (mensaje) {
            return res.status(400).json({
                ok: false,
                mensaje
            });
        }

        const [resultado] = await pool.query(
            `INSERT INTO promocion
             (nombre, descripcion, fecha_inicio, fecha_fin, estado)
             VALUES (?, ?, ?, ?, ?)`,
            [
                nombre.trim(),
                descripcion || null,
                fecha_inicio,
                fecha_fin,
                estado
            ]
        );

        res.status(201).json({
            ok: true,
            mensaje: 'Promoción registrada correctamente',
            id_promocion: resultado.insertId
        });

    } catch (error) {
        console.error('Error al registrar promoción:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al registrar promoción'
        });
    }
});

// PUT - Actualizar promoción
app.put('/api/promociones/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const {
            nombre, descripcion, fecha_inicio,
            fecha_fin, estado
        } = req.body || {};

        const mensaje = validarPromocion({
            nombre, descripcion, fecha_inicio, fecha_fin, estado
        });

        if (mensaje) {
            return res.status(400).json({
                ok: false,
                mensaje
            });
        }

        const [resultado] = await pool.query(
            `UPDATE promocion SET
             nombre = ?, descripcion = ?,
             fecha_inicio = ?, fecha_fin = ?, estado = ?
             WHERE id_promocion = ?`,
            [
                nombre.trim(),
                descripcion || null,
                fecha_inicio,
                fecha_fin,
                estado,
                id
            ]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Promoción no encontrada'
            });
        }

        res.json({
            ok: true,
            mensaje: 'Promoción actualizada correctamente'
        });

    } catch (error) {
        console.error('Error al actualizar promoción:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al actualizar promoción'
        });
    }
});
// GET - Listar incidencias
app.get('/api/incidencias', async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT i.*, c.nombres, c.apellidos
             FROM incidencia i
             INNER JOIN cliente c
             ON i.id_cliente = c.id_cliente
             ORDER BY i.fecha_registro DESC`
        );

        res.json({
            ok: true,
            total: rows.length,
            data: rows
        });

    } catch (error) {
        console.error('Error al consultar incidencias:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al consultar incidencias'
        });
    }
});

// POST - Registrar incidencia
app.post('/api/incidencias', async (req, res) => {
    try {
        const { id_cliente, tipo, descripcion } = req.body || {};

        if (!/^[1-9]\d*$/.test(String(id_cliente))) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Seleccione un cliente válido'
            });
        }

        if (typeof tipo !== 'string' ||
            !tipo.trim() || tipo.trim().length > 30) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Ingrese un tipo de incidencia válido'
            });
        }

        if (typeof descripcion !== 'string' ||
            !descripcion.trim()) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Ingrese una descripción'
            });
        }

        const [clientes] = await pool.query(
            'SELECT id_cliente FROM cliente WHERE id_cliente = ?',
            [id_cliente]
        );

        if (clientes.length === 0) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Cliente no encontrado'
            });
        }

        const [resultado] = await pool.query(
            `INSERT INTO incidencia
             (id_cliente, tipo, descripcion, estado)
             VALUES (?, ?, ?, 'pendiente')`,
            [id_cliente, tipo.trim(), descripcion.trim()]
        );

        res.status(201).json({
            ok: true,
            mensaje: 'Incidencia registrada correctamente',
            id_incidencia: resultado.insertId
        });

    } catch (error) {
        console.error('Error al registrar incidencia:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al registrar incidencia'
        });
    }
});

// PUT - Actualizar incidencia
app.put('/api/incidencias/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { estado, solucion } = req.body || {};

        if (!['pendiente', 'en proceso', 'resuelta'].includes(estado)) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Seleccione un estado válido'
            });
        }

        if (solucion != null && typeof solucion !== 'string') {
            return res.status(400).json({
                ok: false,
                mensaje: 'Ingrese una solución válida'
            });
        }

        if (estado === 'resuelta' && !solucion?.trim()) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Debe ingresar la solución de la incidencia'
            });
        }

        const [resultado] = await pool.query(
            `UPDATE incidencia
             SET estado = ?, solucion = ?
             WHERE id_incidencia = ?`,
            [estado, solucion?.trim() || null, id]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Incidencia no encontrada'
            });
        }

        res.json({
            ok: true,
            mensaje: 'Incidencia actualizada correctamente'
        });

    } catch (error) {
        console.error('Error al actualizar incidencia:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al actualizar incidencia'
        });
    }
});
// GET - Listar segmentos
app.get('/api/segmentos', async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT * FROM segmento'
        );

        res.json({
            ok: true,
            total: rows.length,
            data: rows
        });

    } catch (error) {
        console.error('Error al consultar segmentos:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al consultar segmentos'
        });
    }
});

// POST - Registrar segmento
app.post('/api/segmentos', async (req, res) => {
    try {
        const { nombre, visitas_minimas, gasto_minimo } = req.body || {};

        if (typeof nombre !== 'string' ||
            !nombre.trim() || nombre.trim().length > 50) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Ingrese un nombre válido'
            });
        }

        if (!/^\d+$/.test(String(visitas_minimas)) ||
            Number(visitas_minimas) > 2147483647) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Ingrese una cantidad de visitas válida'
            });
        }

        if (!/^\d{1,8}(\.\d{1,2})?$/.test(String(gasto_minimo))) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Ingrese un gasto mínimo válido'
            });
        }

        const [resultado] = await pool.query(
            `INSERT INTO segmento
             (nombre, visitas_minimas, gasto_minimo)
             VALUES (?, ?, ?)`,
            [nombre.trim(), visitas_minimas, gasto_minimo]
        );

        res.status(201).json({
            ok: true,
            mensaje: 'Segmento registrado correctamente',
            id_segmento: resultado.insertId
        });

    } catch (error) {
        console.error('Error al registrar segmento:', error.message);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                ok: false,
                mensaje: 'El segmento ya está registrado'
            });
        }

        res.status(500).json({
            ok: false,
            mensaje: 'Error al registrar segmento'
        });
    }
});
// GET - Listar promociones asignadas
app.get('/api/clientes-promociones', async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT cp.*, c.nombres, c.apellidos,
             p.nombre AS promocion
             FROM cliente_promocion cp
             INNER JOIN cliente c
             ON cp.id_cliente = c.id_cliente
             INNER JOIN promocion p
             ON cp.id_promocion = p.id_promocion
             ORDER BY cp.fecha_asignacion DESC`
        );

        res.json({
            ok: true,
            total: rows.length,
            data: rows
        });

    } catch (error) {
        console.error('Error al consultar asignaciones:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al consultar promociones asignadas'
        });
    }
});

// POST - Asignar promoción a un cliente
app.post('/api/clientes-promociones', async (req, res) => {
    try {
        const { id_cliente, id_promocion } = req.body || {};

        if (!/^[1-9]\d*$/.test(String(id_cliente)) ||
            !/^[1-9]\d*$/.test(String(id_promocion))) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Seleccione un cliente y una promoción válidos'
            });
        }

        const [clientes] = await pool.query(
            "SELECT id_cliente FROM cliente WHERE id_cliente = ? AND estado = 'activo'",
            [id_cliente]
        );

        if (clientes.length === 0) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Cliente no encontrado o inactivo'
            });
        }

        const [promociones] = await pool.query(
            `SELECT id_promocion FROM promocion
             WHERE id_promocion = ?
             AND estado = 'activa'
             AND fecha_fin >= CURRENT_DATE`,
            [id_promocion]
        );

        if (promociones.length === 0) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Promoción no disponible'
            });
        }

        const [asignaciones] = await pool.query(
            `SELECT id_cliente_promocion
             FROM cliente_promocion
             WHERE id_cliente = ? AND id_promocion = ?`,
            [id_cliente, id_promocion]
        );

        if (asignaciones.length > 0) {
            return res.status(409).json({
                ok: false,
                mensaje: 'El cliente ya tiene esta promoción'
            });
        }

        const [resultado] = await pool.query(
            `INSERT INTO cliente_promocion
             (id_cliente, id_promocion, estado)
             VALUES (?, ?, 'asignada')`,
            [id_cliente, id_promocion]
        );

        res.status(201).json({
            ok: true,
            mensaje: 'Promoción asignada correctamente',
            id_cliente_promocion: resultado.insertId
        });

    } catch (error) {
        console.error('Error al asignar promoción:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al asignar promoción'
        });
    }
});
// POST - Iniciar sesión
app.post('/api/login', async (req, res) => {
    try {
        const { correo, contrasena } = req.body || {};

        if (typeof correo !== 'string' ||
            typeof contrasena !== 'string' ||
            !correo.trim() || !contrasena ||
            Buffer.byteLength(contrasena, 'utf8') > 72) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Ingrese su correo y contraseña válidos'
            });
        }

        const [usuarios] = await pool.query(
            'SELECT * FROM usuario WHERE correo = ?',
            [correo.trim()]
        );

        if (usuarios.length === 0) {
            return res.status(401).json({
                ok: false,
                mensaje: 'Correo o contraseña incorrectos'
            });
        }

        const usuario = usuarios[0];

        const valida = await bcrypt.compare(
            contrasena,
            usuario.contrasena_hash
        );

        if (!valida) {
            return res.status(401).json({
                ok: false,
                mensaje: 'Correo o contraseña incorrectos'
            });
        }

        const token = jwt.sign(
            {
                id_usuario: usuario.id_usuario,
                rol: usuario.rol
            },
            process.env.JWT_SECRET,
            {
                algorithm: 'HS256',
                expiresIn: '2h'
            }
        );

        res.json({
            ok: true,
            mensaje: 'Inicio de sesión correcto',
            token,
            usuario: {
                id_usuario: usuario.id_usuario,
                nombre: usuario.nombre,
                correo: usuario.correo,
                rol: usuario.rol
            }
        });

    } catch (error) {
        console.error('Error al iniciar sesión:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al iniciar sesión'
        });
    }
});
app.get('/api/usuarios', async (req, res) => {
    try {
        if (req.usuario.rol !== 'administrador') {
            return res.status(403).json({
                ok: false,
                mensaje: 'Acceso no autorizado'
            });
        }

        const [rows] = await pool.query(
            'SELECT id_usuario, nombre, correo, rol FROM usuario'
        );

        res.json({
            ok: true,
            total: rows.length,
            data: rows
        });

    } catch (error) {
        console.error('Error al consultar usuarios:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al consultar usuarios'
        });
    }
});
// GET - Listar automatizaciones
app.get('/api/automatizaciones', async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT * FROM automatizacion'
        );

        res.json({
            ok: true,
            total: rows.length,
            data: rows
        });

    } catch (error) {
        console.error('Error al consultar automatizaciones:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al consultar automatizaciones'
        });
    }
});

// POST - Registrar automatizacion
app.post('/api/automatizaciones', async (req, res) => {
    try {
        if (req.usuario.rol !== 'administrador') {
            return res.status(403).json({
                ok: false,
                mensaje: 'Acceso no autorizado'
            });
        }

        const { nombre, tipo } = req.body || {};

        if (typeof nombre !== 'string' ||
            !nombre.trim() || nombre.trim().length > 100) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Ingrese un nombre válido'
            });
        }

        if (typeof tipo !== 'string' ||
            !tipo.trim() || tipo.trim().length > 50) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Ingrese un tipo válido'
            });
        }

        const [resultado] = await pool.query(
            `INSERT INTO automatizacion
             (nombre, tipo, estado)
             VALUES (?, ?, 'activa')`,
            [nombre.trim(), tipo.trim()]
        );

        res.status(201).json({
            ok: true,
            mensaje: 'Automatización registrada correctamente',
            id_automatizacion: resultado.insertId
        });

    } catch (error) {
        console.error('Error al registrar automatización:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al registrar automatización'
        });
    }
});
// GET - Clasificación automática de clientes
app.get('/api/segmentacion', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT
                c.id_cliente,
                c.nombres,
                c.apellidos,
                p.nombre AS preferencia,
                COALESCE(v.total_visitas, 0) AS total_visitas,
                COALESCE(v.gasto_total, 0) AS gasto_total,
                COALESCE(s.nombre, 'Sin segmento') AS segmento

            FROM cliente c

            LEFT JOIN preferencia p
            ON c.id_preferencia = p.id_preferencia

            LEFT JOIN (
                SELECT id_cliente,
                       COUNT(*) AS total_visitas,
                       SUM(gasto) AS gasto_total
                FROM visita
                GROUP BY id_cliente
            ) v ON c.id_cliente = v.id_cliente

            LEFT JOIN segmento s
            ON s.id_segmento = (
                SELECT s2.id_segmento
                FROM segmento s2
                WHERE s2.visitas_minimas <= COALESCE(v.total_visitas, 0)
                AND s2.gasto_minimo <= COALESCE(v.gasto_total, 0)
                ORDER BY s2.visitas_minimas DESC,
                         s2.gasto_minimo DESC,
                         s2.id_segmento ASC
                LIMIT 1
            )

            WHERE c.estado = 'activo'
            ORDER BY c.id_cliente
        `);

        res.json({
            ok: true,
            total: rows.length,
            data: rows
        });

    } catch (error) {
        console.error('Error al segmentar clientes:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al segmentar clientes'
        });
    }
});
// Ejecución automática de promociones vencidas
let ejecutandoVencimientos = false;

async function ejecutarAutomatizaciones() {
    if (ejecutandoVencimientos) return;

    ejecutandoVencimientos = true;
    let conexion;

    try {
        conexion = await pool.getConnection();
        await conexion.beginTransaction();

        const [automatizaciones] = await conexion.query(
            `SELECT id_automatizacion FROM automatizacion
             WHERE tipo = 'vencimiento_promociones'
             AND estado = 'activa'
             FOR UPDATE`
        );

        if (automatizaciones.length > 0) {

            await conexion.query(`
                UPDATE promocion
                SET estado = 'inactiva'
                WHERE fecha_fin < CURRENT_DATE
                AND estado = 'activa'
            `);

            await conexion.query(`
                UPDATE automatizacion
                SET ultima_ejecucion = NOW()
                WHERE tipo = 'vencimiento_promociones'
                AND estado = 'activa'
            `);
        }

        await conexion.commit();

    } catch (error) {
        if (conexion) {
            await conexion.rollback().catch(() => {});
        }

        console.error('Error en automatización:', error.message);

    } finally {
        if (conexion) conexion.release();
        ejecutandoVencimientos = false;
    }
}

ejecutarAutomatizaciones();

setInterval(ejecutarAutomatizaciones, 60000);

// PUT - Canjear promocion
app.put('/api/clientes-promociones/:id/canjear', async (req, res) => {
    try {
        const { id } = req.params;

        const [resultado] = await pool.query(`
            UPDATE cliente_promocion cp
            INNER JOIN promocion p
            ON cp.id_promocion = p.id_promocion
            INNER JOIN cliente c
            ON cp.id_cliente = c.id_cliente
            SET cp.estado = 'canjeada',
                cp.fecha_canje = NOW()
            WHERE cp.id_cliente_promocion = ?
            AND cp.estado = 'asignada'
            AND cp.fecha_canje IS NULL
            AND p.estado = 'activa'
            AND c.estado = 'activo'
            AND CURRENT_DATE BETWEEN p.fecha_inicio AND p.fecha_fin
        `, [id]);

        if (resultado.affectedRows === 0) {
            return res.status(409).json({
                ok: false,
                mensaje: 'La promoción no está disponible para el canje'
            });
        }

        res.json({
            ok: true,
            mensaje: 'Promoción canjeada correctamente'
        });

    } catch (error) {
        console.error('Error al canjear promoción:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al canjear promoción'
        });
    }
});
// GET - Reporte de efectividad de promociones
app.get('/api/reportes/promociones', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT
                p.id_promocion,
                p.nombre,
                p.estado,
                COUNT(cp.id_cliente_promocion) AS total_asignadas,

                SUM(CASE
                    WHEN cp.estado = 'canjeada'
                    THEN 1 ELSE 0
                END) AS total_canjeadas,

                SUM(CASE
                    WHEN cp.estado = 'asignada'
                    THEN 1 ELSE 0
                END) AS pendientes,

                COALESCE(ROUND(
                    SUM(CASE
                        WHEN cp.estado = 'canjeada'
                        THEN 1 ELSE 0
                    END) * 100.0 /
                    NULLIF(COUNT(cp.id_cliente_promocion), 0),
                    2
                ), 0) AS efectividad

            FROM promocion p
            LEFT JOIN cliente_promocion cp
            ON p.id_promocion = cp.id_promocion
            GROUP BY p.id_promocion, p.nombre, p.estado
            ORDER BY p.id_promocion
        `);

        res.json({
            ok: true,
            total: rows.length,
            data: rows
        });

    } catch (error) {
        console.error('Error al generar reporte:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al generar reporte de promociones'
        });
    }
});
// GET - Reporte de clientes
app.get('/api/reportes/clientes', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT
                c.id_cliente,
                c.nombres,
                c.apellidos,
                c.estado,

                COALESCE(v.total_visitas, 0) AS total_visitas,
                COALESCE(v.gasto_total, 0) AS gasto_total,
                COALESCE(p.asignadas, 0) AS promociones_asignadas,
                COALESCE(p.canjeadas, 0) AS promociones_canjeadas,
                COALESCE(i.total_incidencias, 0) AS total_incidencias

            FROM cliente c

            LEFT JOIN (
                SELECT id_cliente,
                       COUNT(*) AS total_visitas,
                       SUM(gasto) AS gasto_total
                FROM visita
                GROUP BY id_cliente
            ) v ON c.id_cliente = v.id_cliente

            LEFT JOIN (
                SELECT id_cliente,
                       COUNT(*) AS asignadas,
                       SUM(CASE
                           WHEN estado = 'canjeada'
                           THEN 1 ELSE 0
                       END) AS canjeadas
                FROM cliente_promocion
                GROUP BY id_cliente
            ) p ON c.id_cliente = p.id_cliente

            LEFT JOIN (
                SELECT id_cliente,
                       COUNT(*) AS total_incidencias
                FROM incidencia
                GROUP BY id_cliente
            ) i ON c.id_cliente = i.id_cliente

            ORDER BY total_visitas DESC, c.id_cliente ASC
        `);

        res.json({
            ok: true,
            total: rows.length,
            data: rows
        });

    } catch (error) {
        console.error('Error al generar reporte:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al generar reporte de clientes'
        });
    }
});
// GET - Personalizar promociones
app.get('/api/promociones/personalizadas/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const [rows] = await pool.query(`
            SELECT
                c.id_cliente,
                c.nombres,
                c.apellidos,
                p.nombre AS preferencia,
                (SELECT COUNT(*) FROM visita v
                 WHERE v.id_cliente = c.id_cliente) AS total_visitas
            FROM cliente c
            LEFT JOIN preferencia p
            ON c.id_preferencia = p.id_preferencia
            WHERE c.id_cliente = ?
            AND c.estado = 'activo'
        `, [id]);

        if (rows.length === 0) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Cliente no encontrado o inactivo'
            });
        }

        const cliente = rows[0];

        let nombre;
        let descripcion;

        if (cliente.total_visitas >= 3) {
            nombre = 'Beneficio de fidelidad';
            descripcion = 'Beneficio de atención preferencial';
        } else {
            nombre = 'Beneficio de bienvenida';
            descripcion = 'Cortesía en cafetería';
        }

        if (cliente.preferencia === 'Eventos') {
            nombre = 'Invitación a evento especial';
            descripcion = 'Invitación a una actividad de entretenimiento';
        }

        res.json({
            ok: true,
            cliente,
            recomendacion: {
                nombre,
                descripcion
            }
        });

    } catch (error) {
        console.error('Error al personalizar:', error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al personalizar promoción'
        });
    }
});
app.listen(PORT, () => {
    console.log(`Servidor en http://localhost:${PORT}`);
});