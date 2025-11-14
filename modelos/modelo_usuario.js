const bcrypt = require('bcryptjs');
const db = require('./conexion');

function _queryUserByEmail(email) {
  const query = {
    orderBy: '"email"',
    equalTo: `"${email}"`
  };
  return db.get('users', query);
}

const Usuario = {
  registrar(nombre, email, password, cb) {
    if (!nombre || !email || !password) return cb(new Error('Faltan datos'));

    _queryUserByEmail(email)
      .then(existing => {
        if (existing && Object.keys(existing).length > 0) {
          return cb(new Error('Email ya registrado'));
        }
        return bcrypt.hash(password, 10).then(hash => {
          const data = { nombre, email, passwordHash: hash };
          return db.push('users', data).then(result => {
            return cb(null, { id: result && result.name ? result.name : null });
          });
        });
      })
      .catch(err => cb(err));
  },

  login(email, password, cb) {
    if (!email || !password) return cb(new Error('Faltan credenciales'));

    _queryUserByEmail(email)
      .then(results => {
        if (!results || Object.keys(results).length === 0) return cb(null, null);
        const key = Object.keys(results)[0];
        const user = results[key];
        const hash = user.passwordHash;
        bcrypt.compare(password, hash, (err, ok) => {
          if (err) return cb(err);
          if (!ok) return cb(null, null);
          const usuarioSinPass = { id: key, nombre: user.nombre, email: user.email };
          return cb(null, usuarioSinPass);
        });
      })
      .catch(err => cb(err));
  }
};

module.exports = Usuario;
