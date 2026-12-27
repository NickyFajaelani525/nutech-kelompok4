require('dotenv').config();

const app = require('./app');
// Logger terstruktur diaktifkan pada Tahap 3 (feature/observability).
// const { log } = require('./middleware/logger');

const PORT = Number(process.env.PORT) || 3000;
const DEPLOY_ENV = process.env.DEPLOY_ENV || 'development';
const APP_VERSION = process.env.APP_VERSION || '1.0.0';

app.listen(PORT, () => {
  console.log(
    `NuTech Digital backend running on port ${PORT} (env=${DEPLOY_ENV}, version=${APP_VERSION})`
  );
});
