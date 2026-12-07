import { log } from './telemetry.mjs';
export function serve(app, port, service, shutdown, sdk) {
  const server = app.listen(port, '0.0.0.0', () => log(service, 'info', 'server.started', { port }));
  let stopping = false;
  async function stop() {
    if (stopping) return;
    stopping = true;
    server.close();
    await shutdown?.();
    server.closeAllConnections();
    await sdk.shutdown();
    process.exit(0);
  }
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
  return server;
}
