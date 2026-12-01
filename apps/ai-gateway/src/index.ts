import { createGatewayApp } from './server';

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
