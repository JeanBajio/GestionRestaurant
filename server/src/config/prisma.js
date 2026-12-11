const { PrismaClient } = require('@prisma/client');
const { PrismaMariaDb } = require('@prisma/adapter-mariadb');
const env = require('./env');

// Prisma 7 exige un adaptateur de pilote pour se connecter directement à MySQL/MariaDB.
// L'API existante continue d'utiliser mysql2 ; ce client est disponible pour les
// nouveaux modules qui souhaitent passer par Prisma.
const adapter = new PrismaMariaDb({
  host: env.dbHost,
  port: env.dbPort,
  user: env.dbUser,
  password: env.dbPassword,
  database: env.dbName,
  connectionLimit: 5,
});

const prisma = new PrismaClient({ adapter });

module.exports = prisma;
