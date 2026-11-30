// La configuración se importa primero: si falta una variable crítica, el error se lanza
// aquí y el proceso termina antes de conectar la base de datos o abrir el puerto.
import { config, connectDB } from './config/index.js';
import app from './app.js';

async function start() {
  try {
    await connectDB();
    console.log('Conexión a MongoDB establecida');
  } catch (error) {
    console.error(`No fue posible conectar a MongoDB: ${error.message}`);
    console.error('Revisa que MONGODB_URI apunte a una base de datos accesible.');
    process.exit(1);
  }

  // Express 5 llama a este callback también cuando listen falla (por ejemplo, puerto ocupado)
  app.listen(config.port, (error) => {
    if (error) {
      console.error(`No fue posible escuchar en el puerto ${config.port}: ${error.message}`);
      process.exit(1);
    }
    console.log(`ShipNow API escuchando en http://localhost:${config.port} (${config.nodeEnv})`);
  });
}

start();
