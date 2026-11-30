# ShipNow API · Pre-entrega 1

Primera versión de **ShipNow**, una API REST para una plataforma de logística, desarrollada desde cero
con Node.js, Express y MongoDB para el curso Programación Backend III de Coderhouse.

Esta entrega deja la base del proyecto: los recursos **Products** y **Users** organizados en capas
(Router → Controller → Service → Repository → Model), una configuración de entorno que se valida al
arrancar y un diccionario de constantes para roles y estados.

## Contenido

- [Tecnologías](#tecnologías)
- [Cómo correr el proyecto](#cómo-correr-el-proyecto)
- [Variables de entorno](#variables-de-entorno)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Arquitectura por capas](#arquitectura-por-capas)
- [Por qué separé esta lógica entre Service y Repository](#por-qué-separé-esta-lógica-entre-service-y-repository)
- [Constantes del dominio](#constantes-del-dominio)
- [Endpoints](#endpoints)
- [Formato de las respuestas](#formato-de-las-respuestas)
- [Tests](#tests)

## Tecnologías

| Herramienta | Uso |
|---|---|
| Node.js 20.19 o superior (módulos ES) | Entorno de ejecución |
| Express 5 | Servidor HTTP y rutas |
| MongoDB + Mongoose 9 | Persistencia |
| dotenv | Carga de variables de entorno desde `.env` |
| bcrypt | Hash de contraseñas |
| Mocha, Chai, Supertest, mongodb-memory-server | Tests |

## Cómo correr el proyecto

Requisitos: Node.js 20.19 o superior y una base MongoDB (local o Atlas).

```bash
git clone https://github.com/mcornejov/coderhouse-backend3-preentrega1.git
cd coderhouse-backend3-preentrega1

pnpm install          # también funciona con: npm install
cp .env.example .env  # y ajusta los valores si hace falta
pnpm start            # o: npm start
```

El servidor queda en `http://localhost:8080` (o el puerto definido en `PORT`):

```bash
curl http://localhost:8080/
# {"status":"success","message":"Bienvenido a ShipNow API"}
```

| Script | Qué hace |
|---|---|
| `pnpm start` | Inicia el servidor (`node src/server.js`) |
| `pnpm dev` | Inicia el servidor y lo reinicia al guardar cambios |
| `pnpm test` | Ejecuta la suite de tests |

## Variables de entorno

Las tres variables son **obligatorias**. El archivo `.env` no se sube al repositorio;
[`.env.example`](.env.example) documenta lo que el proyecto necesita, con valores de uso local y sin credenciales.

| Variable | Descripción | Ejemplo |
|---|---|---|
| `PORT` | Puerto del servidor HTTP (entero entre 1 y 65535) | `8080` |
| `MONGODB_URI` | Cadena de conexión a MongoDB (`mongodb://` o `mongodb+srv://`) | `mongodb://127.0.0.1:27017/shipnow` |
| `NODE_ENV` | Entorno de ejecución: `development`, `test` o `production` | `development` |

La configuración vive en un solo módulo, [`src/config/env.config.js`](src/config/env.config.js), que es
el **único archivo que lee `process.env`**. Carga `.env` con dotenv, valida las variables y exporta un
objeto `config` congelado; el resto del proyecto importa ese objeto desde `src/config/index.js`.

Si falta una variable o tiene un valor inválido, la aplicación **no arranca**: el error se lanza al
importar la configuración, antes de conectar la base de datos o abrir el puerto, y lista todo lo que
hay que corregir. Por ejemplo, al borrar `MONGODB_URI` del `.env`:

```text
Error: Configuración de entorno inválida. La aplicación no puede iniciar:
  - Falta MONGODB_URI: cadena de conexión a MongoDB.
Revisa el archivo .env (puedes partir de .env.example).
```

El proceso termina con código de salida 1.

## Estructura del proyecto

```text
src/
├── config/
│   ├── env.config.js        # lee y valida las variables de entorno
│   ├── db.config.js         # conexión a MongoDB
│   └── index.js             # punto de entrada de la configuración
├── constants/
│   └── index.js             # roles, estados y límites del dominio (objetos congelados)
├── controllers/             # entrada HTTP: req → service → res
│   ├── products.controller.js
│   └── users.controller.js
├── services/                # reglas de negocio
│   ├── products.service.js
│   └── users.service.js
├── repositories/            # acceso a datos (única capa que usa los modelos)
│   ├── products.repository.js
│   └── users.repository.js
├── models/                  # esquemas de Mongoose
│   ├── product.model.js
│   └── user.model.js
├── routes/                  # path + método del controller
│   ├── index.js
│   ├── products.router.js
│   └── users.router.js
├── middlewares/
│   ├── error.middleware.js  # único lugar que arma respuestas de error
│   └── notFound.middleware.js
├── utils/
│   ├── constants.js         # reexporta src/constants
│   ├── errors.js            # AppError y catálogo de errores
│   ├── responses.js
│   └── validators.js
├── app.js                   # arma la aplicación Express y la exporta
└── server.js                # conecta la base y pone el servidor a escuchar
tests/
```

## Arquitectura por capas

```text
Petición HTTP → Router → Controller → Service → Repository → Model → MongoDB
```

| Capa | Responsabilidad | Lo que no hace |
|---|---|---|
| **Router** | Asocia cada path y verbo con un método del controller | No valida, no calcula, no consulta |
| **Controller** | Toma `params`, `query` y `body`, llama al service y responde con el status que corresponde | No conoce Mongoose ni los modelos; no decide reglas |
| **Service** | Valida los datos y aplica las reglas de negocio | No recibe `req` ni `res`; no arma consultas |
| **Repository** | Consulta y guarda. Traduce criterios simples a consultas de Mongoose y devuelve objetos planos | No decide reglas de negocio |
| **Model** | Define el esquema del documento | No contiene lógica de la aplicación |

Cada capa recibe por constructor la capa de la que depende (`new ProductsController(service)`,
`new ProductsService(repository)`, `new ProductsRepository(model)`). Eso permite probar un service
con un repository de mentira, sin base de datos ni servidor, como hacen
[`tests/products.service.test.js`](tests/products.service.test.js) y
[`tests/users.service.test.js`](tests/users.service.test.js).

Las dependencias entre capas no quedan solo como convención:
[`tests/architecture.test.js`](tests/architecture.test.js) lee el código fuente y falla si un controller
importa un repository o un modelo, si un service usa `req`/`res`, si un router contiene lógica o si
aparece `process.env` fuera de la configuración.

## Por qué separé esta lógica entre Service y Repository

El criterio que usé: **el service responde "qué se puede hacer y con qué datos"; el repository
responde "cómo se busca y cómo se guarda"**. Si mañana cambia una regla del negocio, se toca el
service; si cambia la base de datos o la forma de consultar, se toca el repository.

**Productos**

- *El estado se deriva del stock (service).* Un producto con 0 unidades queda `out_of_stock` y con al
  menos una, `available`. Es una regla del negocio, así que la calcula el service (`statusForStock`)
  al crear y cada vez que cambia el stock. El cliente no puede fijar el estado: aunque lo envíe, se
  descarta. El repository recibe el estado ya resuelto y solo lo guarda.
- *El catálogo muestra solo lo disponible (service).* `GET /api/products` devuelve por defecto los
  productos `available`, porque no tiene sentido ofrecer algo que no se puede pedir. Esa decisión es
  del service; el repository solo sabe filtrar por el estado que le indiquen (`getAll({ status })`).
- *Los productos eliminados no existen para el resto de la aplicación (repository).* El borrado es
  lógico (`deletedAt`) y todas las consultas del repository agregan el filtro `deletedAt: null`. Es un
  detalle de cómo se guardan los datos: ni el service ni el controller saben que el documento sigue
  en la base, y ninguno puede olvidarse de filtrar.
- *Proyección, orden y tope (repository).* El repository quita los campos internos (`__v`,
  `deletedAt`), ordena del más nuevo al más antiguo, limita cada listado a 100 documentos y devuelve
  objetos planos en vez de documentos de Mongoose.

**Usuarios**

- *Registro (service).* Normalizar el email, comprobar que no esté registrado, asignar el rol por
  defecto y reemplazar la contraseña por su hash son decisiones del negocio.
- *La contraseña nunca sale de la base (repository + model).* El campo tiene `select: false` y el
  repository usa una proyección pública en todas las consultas, de modo que ningún método puede
  devolver el hash por descuido.
- *Email duplicado en una carrera (repository).* El service consulta antes de crear, pero dos altas
  simultáneas pueden pasar esa consulta a la vez. La garantía final es el índice único de MongoDB: el
  repository reconoce ese rechazo de la base y lo convierte en el mismo error `USER_ALREADY_EXISTS`,
  para que el resto de la aplicación no tenga que conocer códigos de MongoDB.
- *Formato del identificador (repository).* Que un id sea un texto hexadecimal de 24 caracteres es un
  detalle de MongoDB. El repository expone `isValidId` y el service decide qué hacer cuando no es
  válido (responder 400 sin llegar a consultar).

## Constantes del dominio

[`src/constants/index.js`](src/constants/index.js) define los valores fijos con `Object.freeze`:

| Constante | Valores |
|---|---|
| `USER_ROLES` | `ADMIN: 'admin'`, `USER: 'user'`, `DRIVER: 'driver'`, `STORE: 'store'` |
| `PRODUCT_STATUS` | `AVAILABLE: 'available'`, `OUT_OF_STOCK: 'out_of_stock'` |
| `ENVIRONMENTS` | `DEVELOPMENT`, `TEST`, `PRODUCTION` |
| `PRODUCT_LIMITS`, `USER_LIMITS` | Largos mínimos y máximos de los campos |

Modelos, services y configuración importan estas constantes: los `enum` de los esquemas, la
validación de roles, el cálculo del estado y los entornos admitidos salen del mismo lugar. Un test
recorre `src/` y falla si alguno de esos valores aparece escrito a mano fuera de este archivo.

## Endpoints

Base: `http://localhost:8080`

### Productos

| Método | Ruta | Descripción | Respuestas |
|---|---|---|---|
| `GET` | `/api/products` | Lista productos. Por defecto solo los disponibles; `?status=out_of_stock` o `?status=all` cambia el filtro | 200, 400 |
| `GET` | `/api/products/:pid` | Devuelve un producto | 200, 400, 404 |
| `POST` | `/api/products` | Crea un producto | 201, 400 |
| `PUT` | `/api/products/:pid` | Actualiza los campos enviados | 200, 400, 404 |
| `DELETE` | `/api/products/:pid` | Elimina un producto (borrado lógico) | 200, 400, 404 |

Campos: `name` (texto de 2 a 100 caracteres, obligatorio), `price` (número ≥ 0, obligatorio),
`stock` (entero ≥ 0, por defecto 0) y `description` (texto de hasta 500 caracteres, opcional).
`status` lo calcula la API.

```bash
curl -X POST http://localhost:8080/api/products \
  -H "Content-Type: application/json" \
  -d '{"name":"Caja mediana","description":"Caja de cartón de 40 x 30 x 30 cm","price":1500,"stock":10}'
```

```json
{
  "status": "success",
  "payload": {
    "_id": "665f4d0a8f9a1b001234abcd",
    "name": "Caja mediana",
    "description": "Caja de cartón de 40 x 30 x 30 cm",
    "price": 1500,
    "stock": 10,
    "status": "available",
    "createdAt": "2026-11-29T15:00:00.000Z",
    "updatedAt": "2026-11-29T15:00:00.000Z"
  }
}
```

### Usuarios

| Método | Ruta | Descripción | Respuestas |
|---|---|---|---|
| `GET` | `/api/users` | Lista usuarios; `?role=driver` filtra por rol | 200, 400 |
| `GET` | `/api/users/:uid` | Devuelve un usuario | 200, 400, 404 |
| `POST` | `/api/users` | Registra un usuario | 201, 400, 409 |
| `PUT` | `/api/users/:uid` | Actualiza `firstName`, `lastName` o `role` | 200, 400, 404 |
| `DELETE` | `/api/users/:uid` | Elimina un usuario | 200, 400, 404 |

Campos: `firstName`, `lastName`, `email` y `password` (mínimo 8 caracteres) son obligatorios;
`role` es opcional y por defecto vale `user`. La contraseña se guarda como hash de bcrypt y no se
incluye en ninguna respuesta.

```bash
curl -X POST http://localhost:8080/api/users \
  -H "Content-Type: application/json" \
  -d '{"firstName":"Camila","lastName":"Torres","email":"camila.torres@test.com","password":"clave-segura-123"}'
```

Esta versión no incluye autenticación: todos los endpoints son de acceso libre.

## Formato de las respuestas

Respuesta exitosa:

```json
{ "status": "success", "payload": {} }
```

Respuesta de error (siempre con las mismas tres propiedades):

```json
{
  "status": "error",
  "error": "PRODUCT_NOT_FOUND",
  "message": "No se encontró el producto solicitado"
}
```

Los services y repositories lanzan un `AppError` con una entrada del catálogo de
[`src/utils/errors.js`](src/utils/errors.js); el controller no lo captura y el middleware de errores
arma la respuesta. Ningún router ni controller responde errores por su cuenta.

| Código | Status | Cuándo |
|---|---|---|
| `VALIDATION_ERROR` | 400 | Faltan campos, tienen valores inválidos o el filtro no existe |
| `INVALID_ID` | 400 | El identificador no tiene formato válido |
| `INVALID_JSON` | 400 | El cuerpo no es un JSON válido |
| `PRODUCT_NOT_FOUND` | 404 | El producto no existe o fue eliminado |
| `USER_NOT_FOUND` | 404 | El usuario no existe |
| `ROUTE_NOT_FOUND` | 404 | La ruta no existe |
| `USER_ALREADY_EXISTS` | 409 | Ya hay un usuario con ese email |
| `PAYLOAD_TOO_LARGE` | 413 | El cuerpo supera los 100 kB |
| `INTERNAL_SERVER_ERROR` | 500 | Error inesperado; el detalle queda en la consola del servidor, no en la respuesta |

## Tests

```bash
pnpm test    # o: npm test
```

No hace falta tener MongoDB instalado ni un archivo `.env`: la suite levanta una base en memoria con
`mongodb-memory-server` (la primera ejecución descarga el binario de MongoDB) y define sus propias
variables de entorno, así que nunca toca la base de desarrollo.

| Archivo | Qué verifica |
|---|---|
| `tests/config.test.js` | Validación de `PORT`, `MONGODB_URI` y `NODE_ENV`; el servidor real termina con error si falta `MONGODB_URI` |
| `tests/products.service.test.js`, `tests/users.service.test.js` | Reglas de negocio con repositories de mentira, sin base de datos |
| `tests/products.api.test.js`, `tests/users.api.test.js` | Endpoints completos con Supertest: casos exitosos y errores |
| `tests/app.test.js` | Bienvenida, rutas inexistentes y URL mal codificada |
| `tests/architecture.test.js` | Dependencias entre capas, uso de `process.env` y constantes sin literales sueltos |
