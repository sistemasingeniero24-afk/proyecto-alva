const http = require('http');
const querystring = require('querystring');

function post(path, data) {
  return new Promise((resolve, reject) => {
    const postData = querystring.stringify(data);
    const options = {
      hostname: 'localhost',
      port: process.env.PORT ? parseInt(process.env.PORT, 10) : 3000,
      path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(postData),
      },
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body }));
    });

    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

(async () => {
  try {
    console.log('Registering...');
    const reg = await post('/usuarios/register', { nombre: 'Test User', correo: 'testuser@example.com', contrasena: 'secret123' });
    console.log('Register:', reg.status, reg.body);

    console.log('Note: backend expects Firebase token-based login. Use client SDK to obtain idToken and call /usuarios/login (with idToken) or /usuarios/login-token');
  } catch (err) {
    console.error('Error:', err);
  }
})();
