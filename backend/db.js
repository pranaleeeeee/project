const sql = require('mssql');

const config = {
  user: 'appuser',
  password: 'App@1234',
  server: '127.0.0.1',   // no "tcp:" prefix
  port: 1433,
  database: 'candidatedb',
  options: {
    encrypt: false,
    trustServerCertificate: true
  }
};

const poolPromise = new sql.ConnectionPool(config)
  .connect()
  .then(pool => {
    console.log('Connected to SQL Server');
    return pool;
  })
  .catch(err => console.log('Database Connection Failed!', err));

module.exports = { sql, poolPromise };