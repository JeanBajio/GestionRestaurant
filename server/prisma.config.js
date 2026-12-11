// Configuration Prisma (Prisma 7) : la connexion MySQL est lue depuis server/.env.
require('dotenv').config();
const { defineConfig, env } = require('prisma/config');

module.exports = defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: env('DATABASE_URL'),
  },
});
