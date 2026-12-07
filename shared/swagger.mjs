import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import swaggerUi from 'swagger-ui-express';
export function addSwagger(app, service) {
  const source = fileURLToPath(new URL(`../docs/api/${service}.yaml`, import.meta.url));
  const spec = YAML.parse(readFileSync(source, 'utf8'));
  app.get('/openapi.json', (_req, res) => res.json(spec));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(spec));
}
