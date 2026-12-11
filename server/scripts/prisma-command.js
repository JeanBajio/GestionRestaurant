#!/usr/bin/env node
/**
 * Petit lanceur Prisma pour le serveur.
 *
 * Usage :
 *   node scripts/prisma-command.js <action>
 *   npm run prisma:<action>
 *
 * Actions : pull | generate | push | studio | validate | sync
 *   - sync exécute : db pull -> generate -> db push
 */
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const serverRoot = path.resolve(__dirname, '..');
const prismaCli = require.resolve('prisma/build/index.js');

const actions = {
  pull: { label: 'Introspection de la base vers prisma/schema.prisma', args: ['db', 'pull'] },
  generate: { label: 'Génération du client Prisma', args: ['generate'] },
  push: { label: 'Synchronisation du schéma avec la base', args: ['db', 'push'] },
  studio: { label: 'Ouverture de Prisma Studio', args: ['studio'] },
  validate: { label: 'Validation du schéma Prisma', args: ['validate'] },
  sync: { label: 'Synchronisation complète', steps: ['pull', 'generate', 'push'] },
};

const printHelp = () => {
  console.log('Prisma - commandes disponibles :');
  console.log('');
  Object.entries(actions).forEach(([name, action]) => {
    console.log(`  ${name.padEnd(10)} ${action.label}`);
  });
  console.log('');
  console.log('Exemples :');
  console.log('  npm run prisma:pull');
  console.log('  npm run prisma:generate');
  console.log('  npm run prisma:push');
  console.log('  npm run prisma:sync');
};

const run = (args) => {
  const result = spawnSync(process.execPath, [prismaCli, ...args], {
    cwd: serverRoot,
    stdio: 'inherit',
    env: process.env,
  });

  if (result.error) {
    console.error('Impossible de lancer Prisma :', result.error.message);
    return 1;
  }

  return result.status ?? 1;
};

const main = () => {
  const actionName = String(process.argv[2] || '').trim();
  const action = actions[actionName];

  if (!actionName || actionName === 'help' || actionName === '--help' || actionName === '-h') {
    printHelp();
    return 0;
  }

  if (!action) {
    console.error(`Action inconnue : ${actionName}`);
    console.error('');
    printHelp();
    return 1;
  }

  const steps = action.steps || [actionName];
  for (const step of steps) {
    const current = actions[step];
    console.log(`\n> ${current.label}...`);
    const status = run(current.args);
    if (status !== 0) {
      console.error(`\nÉchec de l'étape : ${step}`);
      return status;
    }
  }

  console.log(`\nTerminé : ${action.label}.`);
  return 0;
};

process.exit(main());
