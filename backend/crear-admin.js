const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const readline = require('readline');

require('dotenv').config();

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

rl.question('Ingrese la contraseña del administrador: ', async (contrasena) => {

    let conexion;

    try {
        if (contrasena.length < 12 ||
            Buffer.byteLength(contrasena, 'utf8') > 72) {
            console.log('Ingrese una contraseña de al menos 12 caracteres y máximo 72 bytes');
            return;
        }

        conexion = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT || 3306
        });

        const hash = await bcrypt.hash(contrasena, 12);

        await conexion.execute(
            `INSERT INTO usuario
            (nombre, correo, contrasena_hash, rol)
            VALUES (?, ?, ?, ?)`,
            [
                'Administrador',
                'admin@example.com',
                hash,
                'administrador'
            ]
        );

        console.log('Administrador creado correctamente');

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            console.log('El administrador ya está registrado');
        } else {
            console.log('Error al crear administrador:', error.message);
        }

    } finally {
        rl.close();

        if (conexion) {
            await conexion.end();
        }
    }
});