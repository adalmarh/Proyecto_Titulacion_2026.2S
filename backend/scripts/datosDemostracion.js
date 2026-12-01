// ==========================================================
// BASE DE DATOS DE DEMOSTRACIÓN
// ----------------------------------------------------------
// Crea una base lista para probar el sistema con los tres
// roles: un administrador, una certificadora y dos
// productores, con sus fichas, lotes, eventos de
// trazabilidad, certificaciones, códigos QR y solicitudes.
//
// Todos los usuarios de prueba tienen la contraseña
// RutaCacao2026 (ver INSTALACION.md).
//
// La base de destino es MONGO_URI del archivo .env. Por
// seguridad, si esa base YA TIENE datos el script se detiene
// sin tocar nada: nunca borra ni reemplaza registros.
// Sin --confirmar solo muestra lo que haría.
//
// Uso, desde la carpeta backend:
//   npm run datos-demo                 (solo muestra)
//   npm run datos-demo -- --confirmar  (carga los datos)
//   npm run datos-demo -- --exportar   (escribe los archivos
//      JSON de la carpeta base-de-datos/, sin conectarse)
// ==========================================================

const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const dotenv = require("dotenv");

dotenv.config({ path: path.join(__dirname, "..", ".env"), quiet: true });

const Usuario = require("../models/Usuario");
const Productor = require("../models/Productor");
const Lote = require("../models/Lote");
const EventoTrazabilidad = require("../models/EventoTrazabilidad");
const Certificacion = require("../models/Certificacion");
const CodigoQR = require("../models/CodigoQR");
const SolicitudCuenta = require("../models/SolicitudCuenta");
const SolicitudLote = require("../models/SolicitudLote");
const { VERSION_AVISO_PRIVACIDAD } = require("../utils/privacidad");
const {
  TIPO_CERTIFICACION,
  evaluarAnalisis,
  analisisParaGuardar
} = require("../utils/normaInen176");

const CONFIRMAR = process.argv.includes("--confirmar");
const EXPORTAR = process.argv.includes("--exportar");

const CLAVE_DEMO = "RutaCacao2026";
const CARPETA_EXPORTAR = path.join(__dirname, "..", "..", "base-de-datos");

// Identificadores fijos: así los archivos exportados y la
// carga directa producen exactamente los mismos registros
const id = (n) => new mongoose.Types.ObjectId(n.toString(16).padStart(24, "0"));
const fecha = (texto) => new Date(`${texto}T12:00:00-05:00`);

// Token del QR (64 caracteres hexadecimales, como los reales)
const tokenQR = (codigoLote) =>
  crypto.createHash("sha256").update(`rutacacao-demo-${codigoLote}`).digest("hex");

const urlQR = (token) =>
  `${process.env.QR_FRONTEND_URL || "http://localhost:5173"}/publico/qr/${token}`;


// ==========================================================
// DATOS
// ==========================================================

const construirDatos = () => {
  const clave = bcrypt.hashSync(CLAVE_DEMO, 10);
  const consentimiento = { version: VERSION_AVISO_PRIVACIDAD, fecha: fecha("2026-10-26") };

  // ---------- Usuarios (uno por rol, dos productores) ----------
  const U = { admin: id(0x101), certificadora: id(0x102), pedro: id(0x103), maria: id(0x104) };

  const usuarios = [
    { _id: U.admin, nombre: "Andrea", apellido: "Villacís", email: "administrador@rutacacao-demo.com", rol: "administrador", telefono: "0991234567" },
    { _id: U.certificadora, nombre: "Carla", apellido: "Montesdeoca", email: "certificador@rutacacao-demo.com", rol: "certificador", telefono: "0987654321" },
    { _id: U.pedro, nombre: "Pedro", apellido: "Alvarado", email: "productor@rutacacao-demo.com", rol: "productor", telefono: "0961122334" },
    { _id: U.maria, nombre: "María", apellido: "Zambrano", email: "productora2@rutacacao-demo.com", rol: "productor", telefono: "0975566778" }
  ].map((u) => ({ ...u, password: clave, activo: true, consentimiento }));

  // ---------- Fichas de productores ----------
  const P = { pedro: id(0x201), maria: id(0x202) };

  const productores = [
    {
      _id: P.pedro, nombre: "Pedro", apellido: "Alvarado", cedula: "1204567893",
      telefono: "0961122334", email: "productor@rutacacao-demo.com",
      direccion: "Recinto La Esperanza, vía a Ventanas km 4",
      ubicacion: { provincia: "Los Ríos", canton: "Vinces", parroquia: "Vinces", descripcion: "Finca El Paraíso, junto a la escuela del recinto" },
      produccion: { cantidadEstimadaKg: 1500, estadoGrano: "seco", fechaSiembra: fecha("2025-03-10"), fechaEstimadaCosecha: fecha("2026-09-15") },
      usuario: U.pedro
    },
    {
      _id: P.maria, nombre: "María", apellido: "Zambrano", cedula: "0912345675",
      telefono: "0975566778", email: "productora2@rutacacao-demo.com",
      direccion: "Recinto San Pedro, vía Naranjal",
      ubicacion: { provincia: "Guayas", canton: "Naranjal", parroquia: "Naranjal", descripcion: "Finca Santa Rosa, entrada frente a la piladora" },
      produccion: { cantidadEstimadaKg: 900, estadoGrano: "baba", fechaSiembra: fecha("2025-06-02"), fechaEstimadaCosecha: fecha("2027-02-20") },
      usuario: U.maria
    }
  ];

  // ---------- Lotes ----------
  const L = { l1: id(0x301), l2: id(0x302), l3: id(0x303) };
  const ubicacionDe = (p) => ({ ...productores.find((x) => x._id === p).ubicacion });

  const lotes = [
    {
      _id: L.l1, codigo: "LOT-2026-0001", productor: P.pedro, ubicacion: ubicacionDe(P.pedro),
      descripcion: "Cacao Nacional fino de aroma, fermentado 5 días en cajones y secado al sol",
      fechaSiembra: fecha("2025-03-10"), fechaEstimadaCosecha: fecha("2026-09-15"), fechaCosecha: fecha("2026-09-18"),
      cantidad: 1500, unidad: "kg", estadoGrano: "seco", estado: "almacenado"
    },
    {
      _id: L.l2, codigo: "LOT-2026-0002", productor: P.pedro, ubicacion: ubicacionDe(P.pedro),
      descripcion: "Segunda cosecha del año, cacao Nacional",
      fechaSiembra: fecha("2025-03-10"), fechaEstimadaCosecha: fecha("2026-11-01"), fechaCosecha: fecha("2026-11-05"),
      cantidad: 800, unidad: "kg", estadoGrano: "seco", estado: "cosechado"
    },
    {
      _id: L.l3, codigo: "LOT-2026-0003", productor: P.maria, ubicacion: ubicacionDe(P.maria),
      descripcion: "Cacao Nacional en baba, en desarrollo",
      fechaSiembra: fecha("2025-06-02"), fechaEstimadaCosecha: fecha("2027-02-20"),
      cantidad: 900, unidad: "kg", estadoGrano: "baba", estado: "en_produccion"
    }
  ].map((l) => ({ ...l, producto: "Cacao fino de aroma", activo: true }));

  // ---------- Eventos de trazabilidad ----------
  let n = 0x400;
  const evento = (lote, tipo, dia, descripcion, responsable, ubicacion) =>
    ({ _id: id(++n), lote, tipo, fecha: fecha(dia), descripcion, responsable, ubicacion });

  const vinces = "Finca El Paraíso, Vinces (Los Ríos)";
  const naranjal = "Finca Santa Rosa, Naranjal (Guayas)";

  const eventos = [
    evento(L.l1, "siembra", "2025-03-10", "Siembra de plántulas de cacao Nacional en 1,5 ha", U.pedro, vinces),
    evento(L.l1, "fertilizacion", "2025-09-20", "Abono orgánico (compost de cascarilla de cacao)", U.pedro, vinces),
    evento(L.l1, "control_fitosanitario", "2026-04-12", "Poda sanitaria y retiro de mazorcas con monilia", U.pedro, vinces),
    evento(L.l1, "cosecha", "2026-09-18", "Cosecha de mazorcas maduras y quiebre en la finca", U.pedro, vinces),
    evento(L.l1, "procesamiento", "2026-09-19", "Fermentación de 5 días en cajones de madera con volteo cada 48 h", U.pedro, vinces),
    evento(L.l1, "procesamiento", "2026-09-24", "Secado al sol en tendales durante 6 días hasta 7 % de humedad", U.pedro, vinces),
    evento(L.l1, "almacenamiento", "2026-10-01", "Almacenado en sacos de yute sobre pallets, bodega ventilada", U.pedro, vinces),
    evento(L.l1, "control_calidad", "2026-10-15", "Muestra tomada para el análisis de la NTE INEN 176", U.pedro, vinces),
    evento(L.l2, "siembra", "2025-03-10", "Siembra de plántulas de cacao Nacional", U.pedro, vinces),
    evento(L.l2, "cosecha", "2026-11-05", "Cosecha de la segunda floración", U.pedro, vinces),
    evento(L.l2, "procesamiento", "2026-11-06", "Fermentación de 5 días y secado al sol", U.pedro, vinces),
    evento(L.l3, "siembra", "2025-06-02", "Siembra de cacao Nacional en 1 ha", U.maria, naranjal),
    evento(L.l3, "riego", "2026-08-10", "Riego por gravedad en época seca", U.maria, naranjal),
    evento(L.l3, "fertilizacion", "2026-10-05", "Fertilización con bocashi", U.maria, naranjal)
  ];

  // ---------- Certificaciones ----------
  // 1) Aprobada con grado calculado por la norma (sin firmar,
  //    para probar la firma desde el rol certificador)
  // 2) En revisión, asignada a la certificadora (para probar
  //    el análisis INEN y la aprobación)
  const analisis = {
    humedad: 6.8, peso100Granos: 135, bienFermentados: 78, violetas: 12,
    pizarrosos: 5, mohosos: 0.5, defectuosos: 0.3, materialRelacionado: 0.5,
    materiaExtrana: 0.2, sinHumo: true, sinInfestacion: true, fechaMuestra: "2026-10-15"
  };
  const resultado = evaluarAnalisis(analisis);

  const certificaciones = [
    {
      _id: id(0x501), codigo: "CERT-2026-00001", lote: L.l1, solicitante: U.admin, certificador: U.certificadora,
      tipoCertificacion: TIPO_CERTIFICACION, estado: "aprobada",
      fechaSolicitud: fecha("2026-10-10"), fechaInspeccion: fecha("2026-10-12"),
      fechaEmision: fecha("2026-10-20"), fechaVencimiento: fecha("2027-10-20"),
      codigoVerificacion: "DemoVerif2026Lote1",
      observaciones: "Lote homogéneo, buen aroma floral",
      datosCertificacion: {
        observacionesInspeccion: "Finca con registros de fermentación y secado completos",
        resultadoInspeccion: "Cumple los requisitos de la NTE INEN 176:2021 para cacao fino de aroma",
        cumplimientoRequisitos: true,
        analisisInen: analisisParaGuardar(analisis, resultado),
        redaccionAsistidaIA: false
      }
    },
    {
      _id: id(0x502), codigo: "CERT-2026-00002", lote: L.l2, solicitante: U.admin, certificador: U.certificadora,
      tipoCertificacion: TIPO_CERTIFICACION, estado: "en_revision",
      fechaSolicitud: fecha("2026-11-10"), fechaInspeccion: fecha("2026-11-12"),
      datosCertificacion: { cumplimientoRequisitos: false }
    }
  ].map((c) => ({ ...c, activo: true }));

  // ---------- Códigos QR (lotes 1 y 2) ----------
  const codigosQR = [
    { _id: id(0x601), lote: L.l1, codigo: "LOT-2026-0001" },
    { _id: id(0x602), lote: L.l2, codigo: "LOT-2026-0002" }
  ].map(({ _id, lote, codigo }) => {
    const token = tokenQR(codigo);
    return { _id, lote, token, urlPublica: urlQR(token), activo: true, totalEscaneos: 0 };
  });

  // ---------- Solicitudes pendientes ----------
  const solicitudesCuenta = [
    {
      _id: id(0x701), nombre: "Luis", apellido: "Cedeño", cedula: "1209876547", telefono: "0954433221",
      email: "solicitante@rutacacao-demo.com", password: clave, consentimiento,
      rolSolicitado: "productor", provincia: "Los Ríos", canton: "Quevedo", parroquia: "Quevedo",
      direccion: "Recinto El Vergel", cantidadEstimadaKg: 1200, estadoGrano: "seco",
      fechaSiembra: fecha("2025-01-15"), fechaEstimadaCosecha: fecha("2027-01-30"),
      mensaje: "Deseo registrar mi finca para certificar mi cacao", estado: "pendiente"
    }
  ];

  const solicitudesLote = [
    {
      _id: id(0x801), productor: P.maria, solicitadoPor: U.maria, cantidadKg: 600, estadoGrano: "baba",
      fechaSiembra: fecha("2025-06-02"), fechaEstimadaCosecha: fecha("2027-04-15"),
      mensaje: "Nueva parcela lista para la próxima cosecha", estado: "pendiente"
    }
  ];

  return [
    [Usuario, usuarios],
    [Productor, productores],
    [Lote, lotes],
    [EventoTrazabilidad, eventos],
    [Certificacion, certificaciones],
    [CodigoQR, codigosQR],
    [SolicitudCuenta, solicitudesCuenta],
    [SolicitudLote, solicitudesLote]
  ];
};


// ==========================================================
// VALIDAR CON LOS MODELOS DEL SISTEMA
// ==========================================================

const prepararDocumentos = async () =>
  Promise.all(construirDatos().map(async ([Modelo, filas]) => {
    const docs = await Promise.all(filas.map(async (fila) => {
      const doc = new Modelo(fila);
      const ahora = fila.fechaSolicitud || fila.fechaSiembra || fila.fecha || fecha("2026-10-26");
      doc.createdAt = ahora;
      doc.updatedAt = ahora;
      try {
        await doc.validate();
      } catch (error) {
        throw new Error(`${Modelo.modelName}: ${error.message}`);
      }
      return doc.toObject({ depopulate: true });
    }));
    return { Modelo, coleccion: Modelo.collection.collectionName, docs };
  }));


// ==========================================================
// EXPORTAR A ARCHIVOS JSON (formato de MongoDB Compass)
// ==========================================================

const exportar = (grupos) => {
  const { EJSON } = mongoose.mongo.BSON;
  fs.mkdirSync(CARPETA_EXPORTAR, { recursive: true });

  grupos.forEach(({ coleccion, docs }) => {
    const archivo = path.join(CARPETA_EXPORTAR, `${coleccion}.json`);
    fs.writeFileSync(archivo, EJSON.stringify(docs, null, 2, { relaxed: true }) + "\n");
    console.log(`  ${coleccion}.json  (${docs.length} documentos)`);
  });

  console.log(`\nArchivos escritos en ${CARPETA_EXPORTAR}`);
};


// ==========================================================
// CARGAR EN LA BASE DE DATOS
// ==========================================================

const cargar = async (grupos) => {
  if (!process.env.MONGO_URI) {
    throw new Error("Falta MONGO_URI en backend/.env");
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log(`Base de destino: ${mongoose.connection.name}\n`);

  // Nunca se mezclan datos: la base debe estar vacía
  const ocupadas = [];
  for (const { Modelo, coleccion } of grupos) {
    const total = await Modelo.estimatedDocumentCount();
    if (total > 0) ocupadas.push(`${coleccion} (${total})`);
  }

  if (ocupadas.length > 0) {
    console.log("La base ya tiene datos, no se cargó nada:");
    ocupadas.forEach((c) => console.log(`  - ${c}`));
    console.log("\nUsa una base nueva: cambia el nombre al final de MONGO_URI");
    console.log("(por ejemplo .../rutacacao_demo) y vuelve a ejecutar.");
    process.exitCode = 1;
    return;
  }

  grupos.forEach(({ coleccion, docs }) => console.log(`  ${coleccion}: ${docs.length}`));

  if (!CONFIRMAR) {
    console.log("\nSolo se mostró lo que se cargaría. Para cargarlo:");
    console.log("  npm run datos-demo -- --confirmar");
    return;
  }

  for (const { Modelo, docs } of grupos) {
    await Modelo.createIndexes();
    await Modelo.collection.insertMany(docs);
  }

  console.log(`\nDatos de demostración cargados. Contraseña de todos los usuarios: ${CLAVE_DEMO}`);
};


// ==========================================================

const main = async () => {
  try {
    const grupos = await prepararDocumentos();
    if (EXPORTAR) {
      exportar(grupos);
    } else {
      await cargar(grupos);
    }
  } catch (error) {
    console.error("Error:", error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  }
};

if (require.main === module) {
  main();
}

module.exports = { construirDatos, prepararDocumentos, CLAVE_DEMO };
