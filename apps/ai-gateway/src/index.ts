import * as fs from 'fs';
import * as path from 'path';
import { createGatewayApp } from './server';

function loadRootEnv() {
  const candidates = [
    path.resolve(__dirname, '../../../.env'),
    path.resolve(process.cwd(), '../../.env'),
    path.resolve(process.cwd(), '.env'),
  ];
  for (const envPath of candidates) {
    if (!fs.existsSync(envPath)) continue;
    for (const line of fs.readFileSync(envPath, 'utf-8').split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
    break;
  }
}

loadRootEnv();

const PORT = Number(process.env.AI_GATEWAY_PORT || 8002);
const HOST = process.env.AI_GATEWAY_HOST || '0.0.0.0';

const { app } = createGatewayApp();

app.listen(PORT, HOST, () => {
  process.stdout.write(
    JSON.stringify({
      ts: new Date().toISOString(),
      service: 'ai-gateway',
      status: 'LISTENING',
      port: PORT,
    }) + '\n',
  );
});
