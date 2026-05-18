const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');

async function reset() {
  const conn = await mysql.createConnection(
    'mysql://root:dsaRbLtoJKhYIMzsIxbFyZgfrWAJfGUX@autorack.proxy.rlwy.net:16128/railway'
  );
  const hash = await bcrypt.hash('hr123456', 10);
  await conn.execute("UPDATE users SET password=? WHERE email='hr@company.com'", [hash]);
  console.log('Done! Login with hr123456');
  await conn.end();
}
reset();