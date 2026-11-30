import app from './app';
import { env } from './config/env';

const server = app.listen(env.PORT, () => {
  console.log(`🚀 Servidor rodando em http://localhost:${env.PORT}`);
  console.log(`📋 Ambiente: ${env.NODE_ENV}`);
});

export default server;
