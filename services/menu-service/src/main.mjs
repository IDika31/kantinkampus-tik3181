import { startTelemetry } from '../../../shared/telemetry.mjs';
import { loadConfig } from '../../../shared/config.mjs';
import { openDatabase } from '../../../shared/database.mjs';
import { serve } from '../../../shared/server.mjs';
import { createMenuApp } from './app.mjs';
const sdk = startTelemetry('menu-service');
const config = loadConfig();
const db = openDatabase(config.dbPath);
serve(createMenuApp({ db, config, docs: true }), Number(process.env.PORT || 3001), 'menu-service', () => db.close(), sdk);
