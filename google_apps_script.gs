/**
 * ============================================================================
 * SISTEMA DE RECLAMOS MYG — CÓDIGO GOOGLE APPS SCRIPT OFICIAL (TIEMPO REAL)
 * ============================================================================
 * 
 * INSTRUCCIONES DE INSTALACIÓN:
 * 1. Abra su Google Sheet donde almacena los reclamos.
 * 2. Vaya al menú superior: Extensiones > Apps Script.
 * 3. Borre cualquier código anterior y pegue TODO este contenido.
 * 4. Haga clic en Guardar (ícono de disquete).
 * 5. Haga clic en "Implementar" (botón azul) > "Nueva implementación".
 * 6. Seleccione tipo: "Aplicación web".
 * 7. Ejecutar como: "Yo" (su cuenta).
 * 8. Quién tiene acceso: "Cualquier usuario" (Anyone).
 * 9. Haga clic en "Implementar" y autorice los permisos.
 * 
 * ESTRUCTURA OFICIAL DE COLUMNAS EN LA HOJA "RECLAMOS" (A hasta V - 22 Columnas):
 * A: ID_Reclamo (ej: N° 00001)
 * B: Ruta (ej: Ruta 1)
 * C: Vendedor (ej: BRYAN GOMEZ)
 * D: Cliente
 * E: Teléfono (TEXTO PURO, NO NÚMERO)
 * F: Factura
 * G: Photo / Foto
 * H: Producto
 * I: Motivo
 * J: Fecha
 * K: Hora
 * L: Firma Vendedor
 * M: Firma Cliente
 * N: Proceso Aceptado (SI/NO)
 * O: Proceso Rechazado (SI/NO)
 * P: En Proceso de Entrega (SI/NO)
 * Q: Cambio Entregado (SI/NO)
 * R: Dirección del Cliente
 * S: Cantidad de Producto
 * T: Cambio (SI/NO)           👉 Casilla de verificación
 * U: Devolución (SI/NO)       👉 Casilla de verificación
 * V: Reparación (SI/NO)       👉 Casilla de verificación
 */

function obtenerHojaReclamos() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheets = ss.getSheets();
  var sheet = null;
  
  // Buscar de forma insensible a mayúsculas/minúsculas: "Reclamos", "RECLAMOS", etc.
  for (var i = 0; i < sheets.length; i++) {
    var sName = sheets[i].getName().trim().toLowerCase();
    if (sName === "reclamos") {
      sheet = sheets[i];
      break;
    }
  }

  // Si no existe una hoja llamada "Reclamos", usar la hoja activa o la primera
  if (!sheet) {
    sheet = ss.getActiveSheet() || sheets[0];
  }

  var encabezadosOficiales = [
    "ID_Reclamo", "Ruta", "Vendedor", "Cliente", "Telefono", "Factura",
    "Photo", "Producto", "Motivo", "Fecha", "Hora", "FirmaVendedor", "FirmaCliente",
    "Proceso Aceptado", "Proceso Rechazado", "En Proceso de Entrega", "Cambio Entregado",
    "Dirección del Cliente", "Cantidad de Producto", "Cambio", "Devolución", "Reparación"
  ];

  if (!sheet || sheet.getLastRow() === 0) {
    if (!sheet) sheet = ss.insertSheet("Reclamos");
    sheet.appendRow(encabezadosOficiales);
    sheet.getRange(1, 1, 1, 22).setFontWeight("bold").setBackground("#0F52BA").setFontColor("#FFFFFF");
    sheet.getRange("E:E").setNumberFormat("@"); // Columna E: Teléfono estrictamente como TEXTO
    SpreadsheetApp.flush();
  } else {
    // Asegurar formato de texto en columna E para que no se convierta a número
    sheet.getRange("E:E").setNumberFormat("@");
    
    // Auto-completar encabezados para columnas T (20), U (21), V (22) si faltan
    var lastCol = sheet.getLastColumn();
    if (lastCol < 20) {
      sheet.getRange(1, 20).setValue("Cambio").setFontWeight("bold").setBackground("#0F52BA").setFontColor("#FFFFFF");
    }
    if (lastCol < 21) {
      sheet.getRange(1, 21).setValue("Devolución").setFontWeight("bold").setBackground("#0F52BA").setFontColor("#FFFFFF");
    }
    if (lastCol < 22) {
      sheet.getRange(1, 22).setValue("Reparación").setFontWeight("bold").setBackground("#0F52BA").setFontColor("#FFFFFF");
    }
    SpreadsheetApp.flush();
  }
  return sheet;
}

function obtenerSiguienteFilaVacia(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return 2;
  
  // Buscar si hay filas vacías entre la fila 2 y lastRow
  var colA = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < colA.length; i++) {
    var val = colA[i][0];
    if (val === null || val === undefined || String(val).trim() === "") {
      var fila = i + 2;
      var vals = sheet.getRange(fila, 1, 1, Math.min(sheet.getLastColumn() || 6, 6)).getValues()[0];
      var estaVacia = vals.every(function(v) { return v === null || v === undefined || String(v).trim() === ""; });
      if (estaVacia) {
        return fila;
      }
    }
  }
  return lastRow + 1;
}

function extraerNumeroReclamo(str) {
  if (!str) return 0;
  var m = String(str).match(/(?:N[°º\.]?|#|\b)\s*(\d+)/i);
  return m ? parseInt(m[1], 10) : 0;
}

function buscarFilaPorIdONumero(sheet, idBuscado, facturaOpcional) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  
  var colA = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  var colADisp = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
  var idNorm = String(idBuscado || '').trim().toLowerCase();
  var numBuscado = extraerNumeroReclamo(idBuscado);

  // 1. Búsqueda exacta por ID o por correlativo en Columna A
  for (var i = 0; i < colA.length; i++) {
    var val = String(colA[i][0] || '').trim();
    var valD = String(colADisp[i][0] || '').trim();
    if (val.toLowerCase() === idNorm || valD.toLowerCase() === idNorm) {
      return i + 2;
    }
    var numFila = extraerNumeroReclamo(val) || extraerNumeroReclamo(valD);
    if (numBuscado > 0 && numFila > 0 && numBuscado === numFila) {
      return i + 2;
    }
  }

  // 2. Búsqueda de respaldo por Factura en Columna F (si se proporcionó)
  if (facturaOpcional) {
    var factNorm = String(facturaOpcional).trim().toLowerCase();
    if (factNorm) {
      var colF = sheet.getRange(2, 6, lastRow - 1, 1).getValues();
      for (var j = 0; j < colF.length; j++) {
        var fVal = String(colF[j][0] || '').trim().toLowerCase();
        if (fVal === factNorm) {
          return j + 2;
        }
      }
    }
  }

  return -1;
}

// -------------------------------------------------------------
// 📥 obtenerReclamos: LECTURA DE TODAS LAS FILAS DE "RECLAMOS"
// -------------------------------------------------------------
function obtenerReclamos() {
  const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("RECLAMOS");
  if (!hoja) return [];
  
  const lastRow = hoja.getLastRow();
  if (lastRow < 2) return [];

  const lastCol = Math.max(hoja.getLastColumn(), 22);
  const data = hoja.getRange(2, 1, lastRow - 1, lastCol).getDisplayValues();
  
  // Encabezados para búsqueda inteligente si las columnas cambian
  const headers = hoja.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim().toLowerCase());
  
  let idxId = 0;
  let idxRuta = 1;
  let idxVendedor = 2;
  let idxCliente = 3;
  let idxTelefono = 4;
  let idxFactura = 5;
  let idxProducto = 6;
  let idxMotivo = 7;
  let idxFecha = 8;
  let idxHora = 9;
  let idxFirmaV = 10;
  let idxFirmaC = 11;
  let idxProcAcept = 12;
  let idxProcRech = 13;
  let idxProcEntr = 14;
  let idxCambEntr = 15;
  let idxProdRecib = 16;
  let idxCantidad = 19;
  let idxDireccion = 20;

  for (let c = 0; c < headers.length; c++) {
    const h = headers[c];
    if (h.includes("id")) idxId = c;
    else if (h.includes("ruta")) idxRuta = c;
    else if (h.includes("vendedor")) idxVendedor = c;
    else if (h.includes("cliente") && !h.includes("firma") && !h.includes("direc") && !h.includes("tel")) idxCliente = c;
    else if (h.includes("tel")) idxTelefono = c;
    else if (h.includes("factura")) idxFactura = c;
    else if (h.includes("producto") && !h.includes("cant") && !h.includes("recib")) idxProducto = c;
    else if (h.includes("motivo")) idxMotivo = c;
    else if (h.includes("fecha")) idxFecha = c;
    else if (h.includes("hora")) idxHora = c;
    else if (h.includes("firma") && h.includes("vendedor")) idxFirmaV = c;
    else if (h.includes("firma") && h.includes("cliente")) idxFirmaC = c;
    else if (h.includes("aceptado")) idxProcAcept = c;
    else if (h.includes("rechazado")) idxProcRech = c;
    else if (h.includes("entrega") && !h.includes("cambio")) idxProcEntr = c;
    else if (h.includes("cambio entregado")) idxCambEntr = c;
    else if (h.includes("recibido")) idxProdRecib = c;
    else if (h.includes("cant")) idxCantidad = c;
    else if (h.includes("direc")) idxDireccion = c;
  }

  const lista = [];

  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    const id = row[idxId] ? String(row[idxId]).trim() : ("N° " + ("00000" + (i + 1)).slice(-5));
    if (!id && !row[idxCliente] && !row[idxProducto]) continue;

    let tel = row[idxTelefono] ? String(row[idxTelefono]).trim() : "";
    if (tel.startsWith("'")) tel = tel.substring(1).trim();

    const fechaRaw = row[idxFecha] || "";
    const cantNum = parseInt(row[idxCantidad], 10);

    lista.push({
      id: id,
      idReclamo: id,
      voucherNumber: id,
      ruta: row[idxRuta] || "",
      vendedor: row[idxVendedor] || "",
      cliente: row[idxCliente] || "",
      telefono: tel,
      factura: row[idxFactura] || "",
      producto: row[idxProducto] || "",
      motivo: row[idxMotivo] || "",
      fecha: fechaRaw,
      hora: row[idxHora] || "",
      firmaVendedor: row[idxFirmaV] || "",
      firmaCliente: row[idxFirmaC] || "",
      procesoAceptado: (row[idxProcAcept] || "").trim().toUpperCase() === "SI",
      procesoRechazado: (row[idxProcRech] || "").trim().toUpperCase() === "SI",
      enProcesoEntrega: (row[idxProcEntr] || "").trim().toUpperCase() === "SI",
      cambioEntregado: (row[idxCambEntr] || "").trim().toUpperCase() === "SI",
      productoRecibido: (row[idxProdRecib] || "").trim().toUpperCase() === "SI",
      cantidad: isNaN(cantNum) || cantNum <= 0 ? 1 : cantNum,
      direccion: row[idxDireccion] || ""
    });
  }

  return lista;
}

// -------------------------------------------------------------
// 📥 doGet: RESPONDE AL NAVEGADOR / WEB APP CON LOS RECLAMOS (JSON)
// -------------------------------------------------------------
function doGet(e) {
  try {
    const reclamos = obtenerReclamos();
    return ContentService.createTextOutput(JSON.stringify(reclamos))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ error: error.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// -------------------------------------------------------------
// 📤 doPost: GUARDAR RECLAMO EN HOJA "RECLAMOS"
// -------------------------------------------------------------
function doPost(e) {
  const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("RECLAMOS");
  
  if (!hoja) return ContentService.createTextOutput("ERROR: No encontré la hoja");

  let datosTexto = "{}";
  if (e.postData && e.postData.contents) {
    datosTexto = e.postData.contents;
  }

  try {
    const d = JSON.parse(datosTexto);
    
    hoja.appendRow([
      d.idReclamo || "",
      d.ruta || "",
      d.vendedor || "",
      d.cliente || "",
      d.telefono || "",
      d.factura || "",
      d.producto || "",
      d.motivo || "",
      new Date(),
      "",
      d.firmaVendedor || "",
      d.firmaCliente || "",
      "", "", "", "", "", "", "",
      d.cantidad || "",
      d.direccion || "",
      ""
    ]);

    return ContentService.createTextOutput("OK");
    
  } catch (error) {
    hoja.appendRow(["ERROR:", error.message]);
    return ContentService.createTextOutput("ERROR: " + error.message);
  }
}

// -------------------------------------------------------------
// 🛠️ FUNCIONES DE APOYO PARA FORMATEO DE FECHA Y HORA
// -------------------------------------------------------------
function formatearFecha(val) {
  if (!val) return "";
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  return String(val);
}

function formatearHora(val) {
  if (!val) return "";
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), "HH:mm");
  }
  return String(val);
}
