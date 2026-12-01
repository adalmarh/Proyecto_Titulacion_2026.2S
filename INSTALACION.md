# RutaCacao — Instalación, base de datos y credenciales de prueba

Sistema web para la trazabilidad y certificación de lotes de cacao fino de aroma mediante códigos QR dinámicos.

Este paquete contiene todos los fuentes del aplicativo y una base de datos de demostración. No incluye las carpetas `node_modules` (se descargan con `npm install`) ni archivos `.env` con credenciales reales.

## 1. Contenido

| Carpeta o archivo | Contenido |
|---|---|
| `backend/` | API REST: Node.js, Express 5, MongoDB/Mongoose, JWT |
| `backend/scripts/datosDemostracion.js` | Crea la base de datos de demostración |
| `backend/pruebas/` | Pruebas unitarias (`node:test`) y de integración |
| `frontend/` | Aplicación web: React 19, Vite, React Router |
| `base-de-datos/` | Base de demostración exportada en JSON (una colección por archivo) |
| `backend/.env.example`, `frontend/.env.example` | Variables de entorno necesarias, sin valores reales |
| `render.yaml` | Configuración del despliegue en Render |

## 2. Requisitos

- Node.js 20 o superior
- MongoDB 7 o superior (local, con MongoDB Community Server) o un clúster gratuito de MongoDB Atlas
- Opcional: MongoDB Compass, para ver o importar la base de forma gráfica

## 3. Instalación (Windows PowerShell)

### 3.1 Backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Abrir `backend/.env` y completar como mínimo:

| Variable | Valor de ejemplo |
|---|---|
| `MONGO_URI` | `mongodb://127.0.0.1:27017/rutacacao_demo` |
| `JWT_SECRET` | un texto largo y aleatorio |
| `FIRMA_SECRETO` | otro texto largo y aleatorio |
| `QR_FRONTEND_URL` | `http://localhost:5173` |

El asistente de IA (`GEMINI_API_KEY`) y el aviso por correo (`BREVO_API_KEY`) son opcionales: sin ellos el sistema funciona y solo avisa que no están configurados.

### 3.2 Base de datos de demostración

Elegir **una** de las dos formas.

**A. Con el script (recomendada).** Con `MONGO_URI` apuntando a una base vacía:

```powershell
npm run datos-demo                 # muestra lo que va a cargar
npm run datos-demo -- --confirmar  # carga los datos
```

El script nunca borra ni reemplaza información: si la base ya tiene datos, se detiene sin tocar nada.

**B. Con MongoDB Compass.** Crear la base `rutacacao_demo` y, por cada archivo de `base-de-datos/`, crear una colección con **el mismo nombre del archivo** (sin `.json`) y usar *Add Data → Import JSON or CSV file*. Los nombres son los que usa el sistema: `usuarios`, `productors`, `lotes`, `eventotrazabilidads`, `certificacions`, `codigoqrs`, `solicitudcuentas`, `solicitudlotes`.

Con la línea de comandos de MongoDB (Database Tools) es equivalente:

```powershell
mongoimport --uri "mongodb://127.0.0.1:27017/rutacacao_demo" --collection usuarios --jsonArray --file base-de-datos/usuarios.json
```

(repetir con cada archivo).

### 3.3 Arrancar el backend

```powershell
npm run dev
```

Debe mostrar que está conectado a MongoDB y escuchando en el puerto 5000.

### 3.4 Frontend (en otra terminal)

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Abrir http://localhost:5173.

## 4. Credenciales de prueba

Todos los usuarios de la base de demostración tienen la contraseña **`RutaCacao2026`**.

| Rol | Correo | Qué puede probar |
|---|---|---|
| Administrador | `administrador@rutacacao-demo.com` | Dashboard con gráficas, productores, lotes, usuarios, asignar certificador, aprobar la solicitud de cuenta y la solicitud de lote pendientes, generar y regenerar códigos QR |
| Certificador | `certificador@rutacacao-demo.com` | Certificación `CERT-2026-00002` en revisión: registrar el análisis NTE INEN 176 y aprobarla o rechazarla. Certificación `CERT-2026-00001` aprobada (grado 1): firmarla dentro del sistema y ver la vista previa del PDF |
| Productor | `productor@rutacacao-demo.com` | Sus lotes `LOT-2026-0001` y `LOT-2026-0002`, registrar eventos de trazabilidad, ver su código QR y su certificado, solicitar un lote nuevo |
| Productor (2) | `productora2@rutacacao-demo.com` | Lote `LOT-2026-0003` en producción y una solicitud de lote pendiente; comprobar que no ve los lotes del otro productor |

Datos adicionales para probar:

- **Solicitud de cuenta pendiente:** `solicitante@rutacacao-demo.com` (contraseña `RutaCacao2026`). En *Consultar mi solicitud* aparece como pendiente; cuando el administrador la aprueba, puede iniciar sesión como productor.
- **Consulta pública del QR:** sin iniciar sesión, desde *Códigos QR* (como administrador o productor) abrir el enlace o escanear el QR del lote `LOT-2026-0001`; muestra la trazabilidad y la certificación aprobada.

Los correos `@rutacacao-demo.com` son ficticios y no reciben mensajes.

## 5. Pruebas automáticas

```powershell
cd backend
npm test                  # 108 pruebas unitarias (no usan la base de datos)
npm run test:integracion  # pruebas de integración de la API
```

Las pruebas de integración necesitan en `backend/.env` una base aparte, cuyo nombre contenga «prueba»:

```
MONGO_URI_PRUEBAS=mongodb://127.0.0.1:27017/rutacacao_pruebas
```

Esa base se crea y se borra sola; nunca tocan la de `MONGO_URI`.

## 6. Versión publicada

- Sistema: https://rutacacao.onrender.com
- En el plan gratuito de Render el servidor se suspende tras 15 minutos sin uso; la primera carga puede tardar alrededor de un minuto.
