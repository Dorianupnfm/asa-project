// ============================================
// SISTEMA ASA - BACKEND SIMPLIFICADO
// Node.js + Express + MySQL (Sin MongoDB)
// ============================================

const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

dotenv.config();
const app = express();

// ============= MIDDLEWARE =============
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static('public'));

// ============= CONFIGURACIÓN DB =============
const mysqlPool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'asa_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// ============= MULTER (IMÁGENES) =============
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = 'public/uploads';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// ============= MIDDLEWARE AUTENTICACIÓN =============
const authenticateToken = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Token requerido' });
  
  jwt.verify(token, process.env.JWT_SECRET || 'secret_key', (err, user) => {
    if (err) return res.status(403).json({ error: 'Token inválido' });
    req.user = user;
    next();
  });
};

const isAdmin = (req, res, next) => {
  if (req.user.rol !== 'admin') {
    return res.status(403).json({ error: 'Acceso denegado. Solo administradores' });
  }
  next();
};

// ============= RUTAS PÚBLICAS =============

// Home - Animales destacados
app.get('/api/public/animals-featured', async (req, res) => {
  try {
    const conn = await mysqlPool.getConnection();
    const [animals] = await conn.query(
      'SELECT id, nombre, especie, foto_principal, edad, sexo FROM animales WHERE destacado = 1 LIMIT 6'
    );
    conn.release();
    res.json(animals);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Catálogo de animales con filtros
app.get('/api/public/animals', async (req, res) => {
  try {
    const { especie, tamaño, edad, sexo, ubicacion, page = 1 } = req.query;
    let query = 'SELECT id, nombre, especie, foto_principal, edad, sexo, tamaño, ubicacion FROM animales WHERE estado = "disponible"';
    const params = [];

    if (especie) { query += ' AND especie = ?'; params.push(especie); }
    if (tamaño) { query += ' AND tamaño = ?'; params.push(tamaño); }
    if (edad) { query += ' AND edad = ?'; params.push(edad); }
    if (sexo) { query += ' AND sexo = ?'; params.push(sexo); }
    if (ubicacion) { query += ' AND ubicacion LIKE ?'; params.push(`%${ubicacion}%`); }

    const limit = 12;
    const offset = (page - 1) * limit;
    query += ` LIMIT ${limit} OFFSET ${offset}`;

    const conn = await mysqlPool.getConnection();
    const [animals] = await conn.query(query, params);
    const [countResult] = await conn.query('SELECT COUNT(*) as total FROM animales WHERE estado = "disponible"');
    conn.release();

    res.json({
      animals,
      total: countResult[0].total,
      pages: Math.ceil(countResult[0].total / limit)
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Detalle del animal
app.get('/api/public/animals/:id', async (req, res) => {
  try {
    const conn = await mysqlPool.getConnection();
    const [animal] = await conn.query(
      'SELECT * FROM animales WHERE id = ?',
      [req.params.id]
    );
    const [photos] = await conn.query(
      'SELECT url FROM fotos_animales WHERE animal_id = ?',
      [req.params.id]
    );
    conn.release();

    if (!animal.length) return res.status(404).json({ error: 'Animal no encontrado' });
    res.json({ ...animal[0], photos: photos.map(p => p.url) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Crear solicitud de adopción
app.post('/api/public/adoption-request', async (req, res) => {
  try {
    const { animal_id, nombre, email, telefono, direccion, experiencia, motivo } = req.body;

    const conn = await mysqlPool.getConnection();
    const [result] = await conn.query(
      `INSERT INTO solicitudes_adopcion 
       (animal_id, nombre, email, telefono, direccion, experiencia, motivo, estado, fecha_solicitud)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pendiente', NOW())`,
      [animal_id, nombre, email, telefono, direccion, experiencia, motivo]
    );
    conn.release();

    res.status(201).json({ 
      message: '¡Solicitud enviada exitosamente!',
      id: result.insertId
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Blog/Noticias
app.get('/api/public/posts', async (req, res) => {
  try {
    const { page = 1 } = req.query;
    const limit = 10;
    const offset = (page - 1) * limit;

    const conn = await mysqlPool.getConnection();
    const [posts] = await conn.query(
      'SELECT id, titulo, contenido, imagen, fecha_creacion FROM publicaciones ORDER BY fecha_creacion DESC LIMIT ? OFFSET ?',
      [limit, offset]
    );
    conn.release();
    res.json(posts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Configuración pública
app.get('/api/public/config', async (req, res) => {
  try {
    const conn = await mysqlPool.getConnection();
    const [config] = await conn.query('SELECT * FROM configuraciones');
    conn.release();
    res.json(config[0] || {});
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ============= RUTAS AUTENTICACIÓN =============

// Registro
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, nombre } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);

    const conn = await mysqlPool.getConnection();
    const [result] = await conn.query(
      'INSERT INTO usuarios (email, password, nombre, rol) VALUES (?, ?, ?, "usuario")',
      [email, hashedPassword, nombre]
    );
    conn.release();

    const token = jwt.sign(
      { id: result.insertId, email, rol: 'usuario' },
      process.env.JWT_SECRET || 'secret_key',
      { expiresIn: '7d' }
    );

    res.status(201).json({ token, user: { id: result.insertId, email, nombre, rol: 'usuario' } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const conn = await mysqlPool.getConnection();
    const [users] = await conn.query('SELECT * FROM usuarios WHERE email = ?', [email]);
    conn.release();

    if (!users.length) return res.status(401).json({ error: 'Credenciales inválidas' });

    const user = users[0];
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(401).json({ error: 'Credenciales inválidas' });

    const token = jwt.sign(
      { id: user.id, email: user.email, rol: user.rol },
      process.env.JWT_SECRET || 'secret_key',
      { expiresIn: '7d' }
    );

    res.json({ token, user: { id: user.id, email: user.email, nombre: user.nombre, rol: user.rol } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ============= RUTAS ADMIN =============

// Dashboard estadísticas
app.get('/api/admin/dashboard', authenticateToken, isAdmin, async (req, res) => {
  try {
    const conn = await mysqlPool.getConnection();
    const [animals] = await conn.query('SELECT COUNT(*) as total FROM animales WHERE estado = "disponible"');
    const [adoptions] = await conn.query('SELECT COUNT(*) as total FROM adopciones');
    const [requests] = await conn.query('SELECT COUNT(*) as total FROM solicitudes_adopcion WHERE estado = "pendiente"');
    const [users] = await conn.query('SELECT COUNT(*) as total FROM usuarios');
    conn.release();

    res.json({
      animalesDisponibles: animals[0].total,
      adopcionesCompletadas: adoptions[0].total,
      solicitudesPendientes: requests[0].total,
      usuariosRegistrados: users[0].total
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Gestión de animales - Crear
app.post('/api/admin/animals', authenticateToken, isAdmin, upload.array('fotos', 10), async (req, res) => {
  try {
    const { nombre, especie, raza, edad, sexo, tamaño, ubicacion, descripcion, vacunas, comportamiento, destacado } = req.body;
    const fotoPrincipal = req.files?.length > 0 ? `/uploads/${req.files[0].filename}` : '';

    const conn = await mysqlPool.getConnection();
    const [result] = await conn.query(
      `INSERT INTO animales 
       (nombre, especie, raza, edad, sexo, tamaño, ubicacion, descripcion, vacunas, comportamiento, foto_principal, estado, destacado, fecha_ingreso)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'disponible', ?, NOW())`,
      [nombre, especie, raza, edad, sexo, tamaño, ubicacion, descripcion, vacunas, comportamiento, fotoPrincipal, destacado ? 1 : 0]
    );

    // Guardar fotos adicionales
    for (const file of (req.files || [])) {
      await conn.query(
        'INSERT INTO fotos_animales (animal_id, url) VALUES (?, ?)',
        [result.insertId, `/uploads/${file.filename}`]
      );
    }
    conn.release();

    res.status(201).json({ message: 'Animal creado exitosamente', id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Listar animales (para admin)
app.get('/api/admin/animals', authenticateToken, isAdmin, async (req, res) => {
  try {
    const conn = await mysqlPool.getConnection();
    const [animals] = await conn.query('SELECT * FROM animales ORDER BY fecha_ingreso DESC');
    conn.release();
    res.json(animals);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Editar animal
app.put('/api/admin/animals/:id', authenticateToken, isAdmin, upload.array('fotos'), async (req, res) => {
  try {
    const { nombre, especie, raza, edad, sexo, tamaño, ubicacion, descripcion, vacunas, comportamiento, estado } = req.body;
    const conn = await mysqlPool.getConnection();

    await conn.query(
      `UPDATE animales SET nombre=?, especie=?, raza=?, edad=?, sexo=?, tamaño=?, ubicacion=?, descripcion=?, vacunas=?, comportamiento=?, estado=? WHERE id=?`,
      [nombre, especie, raza, edad, sexo, tamaño, ubicacion, descripcion, vacunas, comportamiento, estado, req.params.id]
    );

    // Agregar nuevas fotos
    for (const file of (req.files || [])) {
      await conn.query(
        'INSERT INTO fotos_animales (animal_id, url) VALUES (?, ?)',
        [req.params.id, `/uploads/${file.filename}`]
      );
    }
    conn.release();

    res.json({ message: 'Animal actualizado exitosamente' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Eliminar animal
app.delete('/api/admin/animals/:id', authenticateToken, isAdmin, async (req, res) => {
  try {
    const conn = await mysqlPool.getConnection();
    await conn.query('DELETE FROM fotos_animales WHERE animal_id = ?', [req.params.id]);
    await conn.query('DELETE FROM animales WHERE id = ?', [req.params.id]);
    conn.release();

    res.json({ message: 'Animal eliminado exitosamente' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Solicitudes de adopción - Listar
app.get('/api/admin/adoption-requests', authenticateToken, isAdmin, async (req, res) => {
  try {
    const { estado, page = 1 } = req.query;
    const limit = 20;
    const offset = (page - 1) * limit;

    const conn = await mysqlPool.getConnection();
    let query = 'SELECT sa.*, a.nombre as animal_nombre FROM solicitudes_adopcion sa JOIN animales a ON sa.animal_id = a.id';
    const params = [];

    if (estado) {
      query += ' WHERE sa.estado = ?';
      params.push(estado);
    }

    query += ` ORDER BY sa.fecha_solicitud DESC LIMIT ${limit} OFFSET ${offset}`;
    const [requests] = await conn.query(query, params);
    conn.release();

    res.json(requests);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Actualizar solicitud de adopción
app.put('/api/admin/adoption-requests/:id', authenticateToken, isAdmin, async (req, res) => {
  try {
    const { estado, notas } = req.body;
    const conn = await mysqlPool.getConnection();

    await conn.query(
      'UPDATE solicitudes_adopcion SET estado = ?, notas_admin = ? WHERE id = ?',
      [estado, notas, req.params.id]
    );

    // Si se aprueba, crear adopción
    if (estado === 'aprobada') {
      const [request] = await conn.query('SELECT animal_id FROM solicitudes_adopcion WHERE id = ?', [req.params.id]);
      await conn.query(
        'INSERT INTO adopciones (animal_id, solicitud_id, fecha_adopcion) VALUES (?, ?, NOW())',
        [request[0].animal_id, req.params.id]
      );
      await conn.query(
        'UPDATE animales SET estado = "adoptado" WHERE id = ?',
        [request[0].animal_id]
      );
    }

    conn.release();
    res.json({ message: 'Solicitud actualizada exitosamente' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Gestión de publicaciones
app.post('/api/admin/posts', authenticateToken, isAdmin, upload.single('imagen'), async (req, res) => {
  try {
    const { titulo, contenido } = req.body;
    const imagen = req.file ? `/uploads/${req.file.filename}` : '';

    const conn = await mysqlPool.getConnection();
    const [result] = await conn.query(
      'INSERT INTO publicaciones (titulo, contenido, imagen, fecha_creacion) VALUES (?, ?, ?, NOW())',
      [titulo, contenido, imagen]
    );
    conn.release();

    res.status(201).json({ message: 'Publicación creada', id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Actualizar configuración
app.put('/api/admin/config', authenticateToken, isAdmin, async (req, res) => {
  try {
    const { mision, vision, historia, telefono, email } = req.body;
    const conn = await mysqlPool.getConnection();

    await conn.query(
      'UPDATE configuraciones SET mision=?, vision=?, historia=?, telefono=?, email=?',
      [mision, vision, historia, telefono, email]
    );
    conn.release();

    res.json({ message: 'Configuración actualizada' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ============= SERVIDOR =============
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Servidor ASA ejecutándose en puerto ${PORT}`);
  console.log(`📊 API disponible en http://localhost:${PORT}/api`);
});