import express from 'express';
import apiRouter from './routes/index.js';
import { notFoundHandler } from './middlewares/notFound.middleware.js';
import { errorHandler } from './middlewares/error.middleware.js';
import { JSON_BODY_LIMIT, RESPONSE_STATUS } from './constants/index.js';

// La aplicación se arma aquí y se exporta sin escuchar en ningún puerto:
// el arranque está en server.js y las pruebas pueden importarla directamente.
const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: JSON_BODY_LIMIT }));

app.get('/', (req, res) => {
  res.json({ status: RESPONSE_STATUS.SUCCESS, message: 'Bienvenido a ShipNow API' });
});

app.use('/api', apiRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
