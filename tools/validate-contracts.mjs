import SwaggerParser from '@apidevtools/swagger-parser';
import { Parser } from '@asyncapi/parser';
import { readFileSync } from 'node:fs';
for (const name of ['openapi','menu-service','order-service','notification-service']) {
  await SwaggerParser.validate(`docs/api/${name}.yaml`);
  console.log(`OpenAPI valid: ${name}`);
}
const { document, diagnostics } = await new Parser().parse(readFileSync('docs/api/asyncapi.yaml', 'utf8'));
const errors = diagnostics.filter(d => d.severity === 0);
if (!document || errors.length) throw new Error(JSON.stringify(errors));
console.log('AsyncAPI valid: 3.0.0');
