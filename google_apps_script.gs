/**
 * ============================================================================
 * SISTEMA DE CONTROL DE CAMBIOS Y RECLAMOS MYG
 * CÓDIGO GOOGLE APPS SCRIPT COMPLETO CON CONTROL DE ACCESO POR ROL
 * ============================================================================
 * 
 * 📋 REGLAS DE SEGURIDAD Y PERMISOS DE LOS 5 BOTONES:
 * 1. 👁️ Ver Detalle:      Visible y usable por TODOS los usuarios (Rutas y Admin)
 * 2. 🖨️ Imprimir Reporte: Visible y usable por TODOS los usuarios (Rutas y Admin)
 * 3. ⚙️ Estado:            Visible y usable por TODOS los usuarios (Rutas y Admin)
 * 4. ✏️ Editar:            SOLO visible y usable por rol 'admin' (verificado en cliente y servidor)
 * 5. 🗑️ Eliminar:          SOLO visible y usable por rol 'admin' (verificado en cliente y servidor)
 * 
 * ⚡ Sin correos fijos: la verificación se realiza dinámicamente mediante el rol/sesión del usuario.
 */

// -------------------------------------------------------------
// 📂 OBTENER O INICIALIZAR LA HOJA "RECLAMOS"
// -------------------------------------------------------------
function obtenerHojaReclamos() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Base de Datos") || 
              ss.getSheetByName("Base de datos") || 
              ss.getSheetByName("BASE DE DATOS") || 
              ss.getSheetByName("RECLAMOS") || 
              ss.getSheetByName("Reclamos") || 
              ss.getActiveSheet();

  // Si la hoja está completamente vacía, estructurar encabezados oficiales (22 columnas)
  if (sheet.getLastRow() === 0) {
    var encabezados = [
      "ID_Reclamo", "Ruta", "Vendedor", "Cliente", "Telefono", "Factura",
      "Photo", "Producto", "Motivo", "Fecha", "Hora", "FirmaVendedor", "FirmaCliente",
      "Proceso Aceptado", "Proceso Rechazado", "En Proceso de Entrega", "Cambio Entregado",
      "Dirección del Cliente", "Cantidad de Producto", "Cambio", "Devolución", "Reparación"
    ];
    sheet.appendRow(encabezados);
    sheet.getRange(1, 1, 1, 22).setFontWeight("bold").setBackground("#0F52BA").setFontColor("#FFFFFF");
    sheet.getRange("E:E").setNumberFormat("@"); // Columna E: Teléfono estrictamente como texto
  }

  return sheet;
}

// -------------------------------------------------------------
// 📥 obtenerReclamos: LECTURA COMPLETA (Para Ver Detalle, Imprimir y Estado)
// -------------------------------------------------------------
function obtenerReclamos() {
  var hoja = obtenerHojaReclamos();
  var lastRow = hoja.getLastRow();
  if (lastRow < 2) return [];

  var lastCol = Math.max(hoja.getLastColumn(), 22);
  var data = hoja.getRange(2, 1, lastRow - 1, lastCol).getDisplayValues();
  var headers = hoja.getRange(1, 1, 1, lastCol).getValues()[0].map(function(h) {
    return String(h || '').trim().toLowerCase();
  });
  
  var idxId = 0, idxRuta = 1, idxVendedor = 2, idxCliente = 3, idxTelefono = 4, idxFactura = 5;
  var idxPhoto = 6, idxProducto = 7, idxMotivo = 8, idxFecha = 9, idxHora = 10;
  var idxFirmaV = 11, idxFirmaC = 12, idxProcAcept = 13, idxProcRech = 14, idxProcEntr = 15;
  var idxCambEntr = 16, idxDireccion = 17, idxCantidad = 18;
  var idxCambio = 19, idxDevolucion = 20, idxReparacion = 21;

  for (var c = 0; c < headers.length; c++) {
    var h = headers[c];
    if (h.includes("id")) idxId = c;
    else if (h.includes("ruta")) idxRuta = c;
    else if (h.includes("vendedor")) idxVendedor = c;
    else if (h.includes("cliente") && !h.includes("firma") && !h.includes("direc") && !h.includes("tel")) idxCliente = c;
    else if (h.includes("tel")) idxTelefono = c;
    else if (h.includes("factura")) idxFactura = c;
    else if (h.includes("photo") || h.includes("foto")) idxPhoto = c;
    else if (h.includes("producto") && !h.includes("cant") && !h.includes("recib")) idxProducto = c;
    else if (h.includes("motivo")) idxMotivo = c;
    else if (h.includes("fecha")) idxFecha = c;
    else if (h.includes("hora")) idxHora = c;
    else if (h.includes("firma") && h.includes("vendedor")) idxFirmaV = c;
    else if (h.includes("firma") && h.includes("cliente")) idxFirmaC = c;
    else if (h.includes("aceptado")) idxProcAcept = c;
    else if (h.includes("rechazado")) idxProcRech = c;
    else if (h.includes("en proceso de entrega") || (h.includes("entrega") && !h.includes("cambio"))) idxProcEntr = c;
    else if (h.includes("cambio entregado")) idxCambEntr = c;
    else if (h.includes("direc")) idxDireccion = c;
    else if (h.includes("cant")) idxCantidad = c;
    else if (h === "cambio") idxCambio = c;
    else if (h.includes("devoluc")) idxDevolucion = c;
    else if (h.includes("reparac")) idxReparacion = c;
  }

  var lista = [];

  for (var i = 0; i < data.length; i++) {
    var row = data[i];
    var id = row[idxId] ? String(row[idxId]).trim() : ("N° " + ("00000" + (i + 1)).slice(-5));
    if (!id && !row[idxCliente] && !row[idxProducto]) continue;

    var tel = row[idxTelefono] ? String(row[idxTelefono]).trim() : "";
    if (tel.indexOf("'") === 0) tel = tel.substring(1).trim();

    var cantNum = parseInt(row[idxCantidad], 10);

    lista.push({
      id: id,
      idReclamo: id,
      voucherNumber: id,
      ruta: row[idxRuta] || "",
      vendedor: row[idxVendedor] || "",
      cliente: row[idxCliente] || "",
      telefono: tel,
      factura: row[idxFactura] || "",
      photo: row[idxPhoto] || "",
      foto: row[idxPhoto] || "",
      producto: row[idxProducto] || "",
      motivo: row[idxMotivo] || "",
      fecha: row[idxFecha] || "",
      hora: row[idxHora] || "",
      firmaVendedor: row[idxFirmaV] || "",
      firmaCliente: row[idxFirmaC] || "",
      procesoAceptado: (row[idxProcAcept] || "").trim().toUpperCase() === "SI",
      procesoRechazado: (row[idxProcRech] || "").trim().toUpperCase() === "SI",
      enProcesoEntrega: (row[idxProcEntr] || "").trim().toUpperCase() === "SI",
      cambioEntregado: (row[idxCambEntr] || "").trim().toUpperCase() === "SI",
      direccion: row[idxDireccion] || "",
      cantidad: isNaN(cantNum) || cantNum <= 0 ? 1 : cantNum,
      cambio: (row[idxCambio] || "").trim().toUpperCase() === "SI",
      devolucion: (row[idxDevolucion] || "").trim().toUpperCase() === "SI",
      reparacion: (row[idxReparacion] || "").trim().toUpperCase() === "SI"
    });
  }

  return lista;
}

// -------------------------------------------------------------
// 📥 conseguirDatosCompletos: FUNCIÓN DIRECTA PARA google.script.run
// -------------------------------------------------------------
function conseguirDatosCompletos(id) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var hoja = ss.getSheetByName('Base de Datos') || 
             ss.getSheetByName('Base de datos') || 
             ss.getSheetByName('RECLAMOS') || 
             ss.getSheetByName('Reclamos') || 
             ss.getActiveSheet();

  if (!hoja) return {};

  var filas = hoja.getDataRange().getDisplayValues(); // getDisplayValues formatea fechas y números limpios
  var idBuscado = String(id || '').trim().toLowerCase();

  for (var i = 0; i < filas.length; i++) {
    var idFila = String(filas[i][0] || '').trim().toLowerCase();
    if (idFila === idBuscado || idFila.replace(/[^0-9]/g, '') === idBuscado.replace(/[^0-9]/g, '')) {
      return {
        id: filas[i][0] || id,
        fecha: (filas[i][1] || "") + (filas[i][10] && filas[i][1] != filas[i][10] ? " " + filas[i][10] : ""),
        ruta: filas[i][2] || filas[i][1] || "",
        vendedor: filas[i][3] || filas[i][2] || "",
        cliente: filas[i][4] || filas[i][3] || "",
        telefono: filas[i][5] || filas[i][4] || "",
        direccion: filas[i][6] || filas[i][17] || "",
        factura: filas[i][7] || filas[i][5] || "",
        producto: filas[i][8] || filas[i][7] || "",
        cantidad: filas[i][9] || filas[i][18] || 1,
        motivo: filas[i][10] || filas[i][8] || "",
        tipo: filas[i][11] || ((filas[i][19] == "SI") ? "Cambio" : ((filas[i][20] == "SI") ? "Devolución" : "Reparación")),
        estado: filas[i][12] || ((filas[i][16] == "SI") ? "Cambio Entregado" : ((filas[i][15] == "SI") ? "En Proceso de Entrega" : ((filas[i][13] == "SI") ? "Proceso Aceptado" : "Pendiente")))
      };
    }
  }
  return {};
}

// -------------------------------------------------------------
// 📥 obtenerReclamoPorId: BUSCAR UN SOLO RECLAMO POR CORRELATIVO O ID
// -------------------------------------------------------------
function obtenerReclamoPorId(idBuscado) {
  var todos = obtenerReclamos();
  var idNorm = String(idBuscado || '').trim().toLowerCase();
  for (var i = 0; i < todos.length; i++) {
    var item = todos[i];
    if (String(item.id || '').trim().toLowerCase() === idNorm || 
        String(item.idReclamo || '').trim().toLowerCase() === idNorm ||
        String(item.voucherNumber || '').trim().toLowerCase() === idNorm) {
      return item;
    }
  }
  return null;
}

// -------------------------------------------------------------
// 📥 doGet: LECTURA EN TIEMPO REAL E IMPRESIÓN LIMPIA DE REPORTE
// -------------------------------------------------------------
function doGet(e) {
  try {
    var action = e && e.parameter && e.parameter.action ? String(e.parameter.action).toLowerCase() : "";
    var id = e && e.parameter && e.parameter.id ? String(e.parameter.id).trim() : "";

    // 🖨️ ACCIÓN: ABRIR REPORTE LIMPIO PARA IMPRESIÓN
    if ((action === "imprimir" || action === "print") && id) {
      var reclamo = obtenerReclamoPorId(id);
      if (!reclamo) {
        return HtmlService.createHtmlOutput("<h3 style='font-family:sans-serif; color:#b91c1c; text-align:center; margin-top:50px;'>❌ No se encontró el reclamo con ID: " + id + "</h3>");
      }
      var html = generarPlantillaImpresionHtml(reclamo);
      return HtmlService.createHtmlOutput(html)
        .setTitle("Reporte de Reclamo - " + reclamo.id)
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
    }

    // Por defecto: Entrega todos los reclamos en JSON a la app
    var reclamos = obtenerReclamos();
    return ContentService.createTextOutput(JSON.stringify(reclamos))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: error.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// -------------------------------------------------------------
// 📄 generarPlantillaImpresionHtml: VISTA LIMPIA LISTA PARA IMPRIMIR
// -------------------------------------------------------------
function generarPlantillaImpresionHtml(r) {
  var fotoHtml = (r.photo || r.foto) 
    ? "<div class='campo completo' style='text-align:center; padding:8px;'>" +
        "<strong style='color:#0F52BA; font-size:11px; display:block; margin-bottom:4px;'>📷 Foto del Producto con Falla:</strong>" +
        "<img src='" + (r.photo || r.foto) + "' style='max-height:160px; max-width:100%; border-radius:6px; object-fit:contain; border:1px solid #cbd5e1;'>" +
      "</div>" 
    : "";

  var firmaVendedorHtml = (r.firmaVendedor && r.firmaVendedor.indexOf("data:image") === 0)
    ? "<img src='" + r.firmaVendedor + "' style='max-height:55px; max-width:160px; object-fit:contain; margin-bottom:3px;'><br>"
    : "<div style='height:45px;'></div>";

  var firmaClienteHtml = (r.firmaCliente && r.firmaCliente.indexOf("data:image") === 0)
    ? "<img src='" + r.firmaCliente + "' style='max-height:55px; max-width:160px; object-fit:contain; margin-bottom:3px;'><br>"
    : "<div style='height:45px;'></div>";

  return "<!DOCTYPE html>" +
    "<html lang='es'>" +
    "<head>" +
      "<meta charset='UTF-8'>" +
      "<meta name='viewport' content='width=device-width, initial-scale=1.0'>" +
      "<title>Reporte de Reclamo - " + (r.id || "") + "</title>" +
      "<style>" +
        "@page { size: A4 portrait; margin: 10mm; }" +
        "* { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }" +
        "body { background: #FFFFFF; color: #1e293b; padding: 12px; font-size: 12px; line-height: 1.4; }" +
        ".barra-superior-imprimir { display: flex; justify-content: center; gap: 12px; margin-bottom: 12px; position: sticky; top: 0; background: #ffffff; padding: 8px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); z-index: 999; }" +
        ".btn-accion { padding: 9px 18px; font-size: 13px; font-weight: 800; border: none; border-radius: 6px; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; }" +
        ".btn-imprimir { background: #0F52BA; color: #ffffff; box-shadow: 0 2px 6px rgba(15,82,186,0.3); }" +
        ".btn-volver { background: #64748b; color: #ffffff; }" +
        ".reporte-contenedor { max-width: 800px; margin: 0 auto; border: 1.5px solid #cbd5e1; border-radius: 8px; padding: 16px; background: #FFFFFF; }" +
        ".cabecera { display: flex; align-items: center; justify-content: space-between; background: linear-gradient(135deg, #0F52BA 0%, #1565C0 100%); color: white; padding: 12px 18px; border-radius: 8px; margin-bottom: 12px; }" +
        ".cabecera-izq { display: flex; align-items: center; gap: 12px; }" +
        ".cabecera-logo { width: 50px; height: 50px; background: white; border-radius: 8px; padding: 4px; object-fit: contain; }" +
        ".cabecera-titulo { font-size: 17px; font-weight: 800; }" +
        ".cabecera-sub { font-size: 11px; opacity: 0.92; }" +
        ".cabecera-der { text-align: right; }" +
        ".badge-correlativo { font-size: 18px; font-weight: 900; color: #FFD54F; background: rgba(0,0,0,0.3); padding: 4px 12px; border-radius: 6px; display: inline-block; margin-top: 3px; }" +
        ".grid-datos { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px; }" +
        ".campo { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 12px; font-size: 12px; display: flex; flex-direction: column; justify-content: center; }" +
        ".campo.completo { grid-column: span 2; }" +
        ".campo strong { color: #0F52BA; font-size: 10.5px; text-transform: uppercase; margin-bottom: 2px; font-weight: 800; }" +
        ".campo span { color: #0f172a; font-weight: 700; font-size: 13px; }" +
        ".destacado-azul { background: #eff6ff !important; border-color: #93c5fd !important; }" +
        ".seccion-tipos { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 12px; margin-bottom: 10px; }" +
        ".tipos-fila { display: flex; gap: 16px; margin-top: 4px; font-weight: 700; }" +
        ".tipo-item { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 6px; font-size: 12px; border: 1px solid #cbd5e1; background: white; }" +
        ".tipo-item.activo { border-color: #0F52BA; background: #eff6ff; color: #0F52BA; }" +
        ".seccion-estados { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 12px; margin-bottom: 12px; }" +
        ".estados-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-top: 4px; text-align: center; font-size: 11px; font-weight: 700; }" +
        ".estado-box { padding: 6px 4px; border-radius: 6px; border: 1px solid #cbd5e1; background: white; color: #64748b; }" +
        ".estado-box.activo-verde { background: #ecfdf5; border-color: #10b981; color: #047857; }" +
        ".estado-box.activo-rojo { background: #fef2f2; border-color: #ef4444; color: #b91c1c; }" +
        ".estado-box.activo-naranja { background: #fff7ed; border-color: #f97316; color: #c2410c; }" +
        ".estado-box.activo-azul { background: #eff6ff; border-color: #3b82f6; color: #1d4ed8; }" +
        ".seccion-firmas { border: 1px solid #cbd5e1; background: #f8fafc; border-radius: 6px; padding: 12px; margin-top: 10px; }" +
        ".firmas-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 14px; text-align: center; }" +
        ".firma-caja { border-top: 1.5px solid #64748b; padding-top: 6px; min-height: 80px; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; }" +
        ".firma-caja span { font-size: 11px; font-weight: 800; color: #334155; text-transform: uppercase; }" +
        "@media print { body { padding: 0; } .barra-superior-imprimir { display: none !important; } .reporte-contenedor { border: none; padding: 0; } }" +
      "</style>" +
    "</head>" +
    "<body>" +
      "<div class='barra-superior-imprimir'>" +
        "<button class='btn-accion btn-imprimir' onclick='window.print();'>🖨️ Imprimir / Guardar en PDF</button>" +
        "<button class='btn-accion btn-volver' onclick='if(window.history.length > 1) { window.history.back(); } else { window.close(); }'>✕ Volver</button>" +
      "</div>" +
      "<div class='reporte-contenedor'>" +
        "<div class='cabecera'>" +
          "<div class='cabecera-izq'>" +
            "<img src='https://drive.google.com/uc?id=1lgJvo_v5BIBLsgGZIGpgjGtfMZKEC474' class='cabecera-logo' alt='Logo MYG' onerror=\"this.style.display='none'\">" +
            "<div>" +
              "<div class='cabecera-titulo'>Sistema de Reclamos MYG</div>" +
              "<div class='cabecera-sub'>Comprobante de Control de Cambios y Reclamos</div>" +
            "</div>" +
          "</div>" +
          "<div class='cabecera-der'>" +
            "<div style='font-size:10px; opacity:0.9;'>N° RECLAMO</div>" +
            "<div class='badge-correlativo'>" + (r.id || "-") + "</div>" +
          "</div>" +
        "</div>" +

        "<div class='grid-datos'>" +
          "<div class='campo'><strong>ID Reclamo:</strong><span>" + (r.id || "-") + "</span></div>" +
          "<div class='campo'><strong>Fecha y Hora:</strong><span>" + (r.fecha || "-") + " " + (r.hora || "") + "</span></div>" +
          "<div class='campo'><strong>Ruta:</strong><span>" + (r.ruta || "-") + "</span></div>" +
          "<div class='campo'><strong>Vendedor:</strong><span>" + (r.vendedor || "-") + "</span></div>" +
          "<div class='campo'><strong>Nombre del Cliente:</strong><span>" + (r.cliente || "-") + "</span></div>" +
          "<div class='campo destacado-azul'><strong>📞 Teléfono:</strong><span style='color:#0F52BA; font-size:14px;'>" + (r.telefono || "-") + "</span></div>" +
          "<div class='campo completo'><strong>📍 Dirección del Cliente:</strong><span>" + (r.direccion || "-") + "</span></div>" +
          "<div class='campo'><strong>N° Factura:</strong><span>" + (r.factura || "-") + "</span></div>" +
          "<div class='campo'><strong>Cantidad:</strong><span>" + (r.cantidad || 1) + " unidad(es)</span></div>" +
          "<div class='campo completo'><strong>Producto con Falla:</strong><span>" + (r.producto || "-") + "</span></div>" +
          "<div class='campo completo'><strong>Motivo del Reclamo:</strong><span>" + (r.motivo || "-") + "</span></div>" +
          fotoHtml +
        "</div>" +

        "<div class='seccion-tipos'>" +
          "<strong style='color:#0F52BA; font-size:10.5px; text-transform:uppercase;'>🏷️ Tipo de Solicitud:</strong>" +
          "<div class='tipos-fila'>" +
            "<div class='tipo-item " + (r.cambio ? "activo" : "") + "'>" + (r.cambio ? "☑️" : "⬜") + " 🔄 Cambio</div>" +
            "<div class='tipo-item " + (r.devolucion ? "activo" : "") + "'>" + (r.devolucion ? "☑️" : "⬜") + " ↩️ Devolución</div>" +
            "<div class='tipo-item " + (r.reparacion ? "activo" : "") + "'>" + (r.reparacion ? "☑️" : "⬜") + " 🛠️ Reparación</div>" +
          "</div>" +
        "</div>" +

        "<div class='seccion-estados'>" +
          "<strong style='color:#0F52BA; font-size:10.5px; text-transform:uppercase;'>📋 Estados del Proceso:</strong>" +
          "<div class='estados-grid'>" +
            "<div class='estado-box " + (r.procesoAceptado ? "activo-verde" : "") + "'>" + (r.procesoAceptado ? "☑️" : "⬜") + " Aceptado</div>" +
            "<div class='estado-box " + (r.procesoRechazado ? "activo-rojo" : "") + "'>" + (r.procesoRechazado ? "☑️" : "⬜") + " Rechazado</div>" +
            "<div class='estado-box " + (r.enProcesoEntrega ? "activo-naranja" : "") + "'>" + (r.enProcesoEntrega ? "☑️" : "⬜") + " En Proceso</div>" +
            "<div class='estado-box " + (r.cambioEntregado ? "activo-azul" : "") + "'>" + (r.cambioEntregado ? "☑️" : "⬜") + " Entregado</div>" +
          "</div>" +
        "</div>" +

        "<div class='seccion-firmas'>" +
          "<div class='firmas-grid'>" +
            "<div class='firma-caja'>" + firmaClienteHtml + "<span>Firma del Cliente</span></div>" +
            "<div class='firma-caja'>" + firmaVendedorHtml + "<span>Firma del Vendedor</span></div>" +
            "<div class='firma-caja'><div style='height:45px;'></div><span>Firma del Administrador</span></div>" +
          "</div>" +
        "</div>" +
      "</div>" +

      "<script>" +
        "window.onload = function() {" +
          "setTimeout(function() { window.print(); }, 350);" +
        "};" +
      "</script>" +
    "</body>" +
    "</html>";
}

// -------------------------------------------------------------
// 📤 doPost: PROCESAMIENTO Y VALIDACIÓN DE PERMISOS POR ROL
// -------------------------------------------------------------
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    try { lock.waitLock(15000); } catch(lErr) {}

    var rawData = e.postData && e.postData.contents ? e.postData.contents : "{}";
    var d = JSON.parse(rawData);
    var sheet = obtenerHojaReclamos();
    
    var accion = String(d.action || d.metodo || d.tipo || '').toLowerCase();
    var idReclamo = String(d.id || d.idReclamo || d.ID_Reclamo || d.voucherNumber || '').trim();
    
    // 🔑 VERIFICACIÓN DINÁMICA DE ROL (Sin correos electrónicos fijos)
    var rolUsuario = String(d.rol || d.role || d.userRole || '').trim().toLowerCase();
    var esAdmin = (rolUsuario === "admin" || rolUsuario === "administrador");

    // =========================================================
    // 1. 🗑️ BOTÓN ELIMINAR — RESTRINGIDO ESTRICTAMENTE AL ADMIN
    // =========================================================
    if (accion === "eliminar" || accion === "borrar" || accion === "delete" || d.delete === true) {
      if (!esAdmin) {
        try { lock.releaseLock(); } catch(e) {}
        return ContentService.createTextOutput(JSON.stringify({
          ok: false,
          error: "⛔ ACCESO DENEGADO: Solo el Administrador tiene autorización para eliminar reclamos."
        })).setMimeType(ContentService.MimeType.JSON);
      }

      var filaEliminar = buscarFilaPorIdONumero(sheet, idReclamo, d.factura);
      if (filaEliminar !== -1) {
        sheet.deleteRow(filaEliminar);
        SpreadsheetApp.flush();
        try { lock.releaseLock(); } catch(e) {}
        return ContentService.createTextOutput(JSON.stringify({
          ok: true,
          mensaje: "Reclamo eliminado correctamente",
          id: idReclamo
        })).setMimeType(ContentService.MimeType.JSON);
      }

      try { lock.releaseLock(); } catch(e) {}
      return ContentService.createTextOutput(JSON.stringify({
        ok: false,
        error: "No se encontró el reclamo con ID: " + idReclamo
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // =========================================================
    // 2. ✏️ BOTÓN EDITAR — RESTRINGIDO ESTRICTAMENTE AL ADMIN
    // =========================================================
    var esEdicion = (accion === "actualizar" || accion === "editar" || accion === "modificar" || d.esActualizacion === true);
    if (esEdicion) {
      if (!esAdmin) {
        try { lock.releaseLock(); } catch(e) {}
        return ContentService.createTextOutput(JSON.stringify({
          ok: false,
          error: "⛔ ACCESO DENEGADO: Solo el Administrador tiene autorización para editar reclamos."
        })).setMimeType(ContentService.MimeType.JSON);
      }

      var filaEditar = buscarFilaPorIdONumero(sheet, idReclamo, d.factura);
      if (filaEditar !== -1) {
        var filaActualizada = generarFilaValores(d, idReclamo);
        sheet.getRange(filaEditar, 1, 1, filaActualizada.length).setValues([filaActualizada]);
        sheet.getRange(filaEditar, 5).setNumberFormat("@"); // Teléfono como texto
        SpreadsheetApp.flush();
        try { lock.releaseLock(); } catch(e) {}
        return ContentService.createTextOutput(JSON.stringify({
          ok: true,
          mensaje: "Reclamo editado correctamente",
          id: idReclamo,
          fila: filaEditar
        })).setMimeType(ContentService.MimeType.JSON);
      }

      try { lock.releaseLock(); } catch(e) {}
      return ContentService.createTextOutput(JSON.stringify({
        ok: false,
        error: "No se encontró el reclamo a editar con ID: " + idReclamo
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // =========================================================
    // 3. ⚙️ BOTÓN ESTADO — ACTUALIZACIÓN DE ESTADOS
    // =========================================================
    if (accion === "estado" || accion === "actualizarestado") {
      var filaEstado = buscarFilaPorIdONumero(sheet, idReclamo, d.factura);
      if (filaEstado !== -1) {
        if (d.procesoAceptado !== undefined) sheet.getRange(filaEstado, 14).setValue(d.procesoAceptado ? "SI" : "NO");
        if (d.procesoRechazado !== undefined) sheet.getRange(filaEstado, 15).setValue(d.procesoRechazado ? "SI" : "NO");
        if (d.enProcesoEntrega !== undefined) sheet.getRange(filaEstado, 16).setValue(d.enProcesoEntrega ? "SI" : "NO");
        if (d.cambioEntregado !== undefined) sheet.getRange(filaEstado, 17).setValue(d.cambioEntregado ? "SI" : "NO");
        SpreadsheetApp.flush();
        try { lock.releaseLock(); } catch(e) {}
        return ContentService.createTextOutput(JSON.stringify({
          ok: true,
          mensaje: "Estados actualizados correctamente",
          id: idReclamo
        })).setMimeType(ContentService.MimeType.JSON);
      }
    }

    // =========================================================
    // 4. ➕ CREACIÓN DE NUEVO RECLAMO (Abierto a Rutas y Admin)
    // =========================================================
    var filaValores = generarFilaValores(d, idReclamo);
    var filaNueva = obtenerSiguienteFilaVacia(sheet);
    sheet.getRange(filaNueva, 1, 1, filaValores.length).setValues([filaValores]);
    sheet.getRange(filaNueva, 5).setNumberFormat("@"); // Teléfono como texto
    SpreadsheetApp.flush();

    try { lock.releaseLock(); } catch(e) {}
    return ContentService.createTextOutput(JSON.stringify({
      ok: true,
      mensaje: "Reclamo guardado exitosamente",
      id: idReclamo,
      fila: filaNueva
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    try { lock.releaseLock(); } catch(e) {}
    return ContentService.createTextOutput(JSON.stringify({
      ok: false,
      error: error.message
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

// -------------------------------------------------------------
// 🛠️ FUNCIONES DE SOPORTE PARA FILAS Y BÚSQUEDAS
// -------------------------------------------------------------
function generarFilaValores(d, idReclamo) {
  var telRaw = d.telefono != null ? d.telefono : (d.Telefono != null ? d.Telefono : '');
  var telTexto = String(telRaw).trim();
  if (telTexto.indexOf("'") === 0) telTexto = telTexto.substring(1).trim();
  var telParaHoja = telTexto ? ("'" + telTexto) : "";

  var fechaStr = d.fecha || Utilities.formatDate(new Date(), Session.getScriptTimeZone() || "GMT-6", "yyyy-MM-dd");
  var horaStr = d.hora || Utilities.formatDate(new Date(), Session.getScriptTimeZone() || "GMT-6", "HH:mm");
  var cantidad = parseInt(d.cantidad, 10);
  if (isNaN(cantidad) || cantidad <= 0) cantidad = 1;

  return [
    idReclamo || "",
    d.ruta || d.Ruta || "",
    d.vendedor || d.Vendedor || "",
    d.cliente || d.Cliente || "",
    telParaHoja,
    d.factura || d.Factura || "",
    d.photo || d.foto || "",
    d.producto || d.Producto || "",
    d.motivo || d.Motivo || "",
    fechaStr,
    horaStr,
    d.firmaVendedor || d.FirmaVendedor || "",
    d.firmaCliente || d.FirmaCliente || "",
    d.procesoAceptado ? "SI" : "NO",
    d.procesoRechazado ? "SI" : "NO",
    d.enProcesoEntrega ? "SI" : "NO",
    d.cambioEntregado ? "SI" : "NO",
    d.direccion || d.Direccion || "",
    cantidad,
    d.cambio ? "SI" : "NO",
    d.devolucion ? "SI" : "NO",
    d.reparacion ? "SI" : "NO"
  ];
}

function buscarFilaPorIdONumero(sheet, idBuscado, facturaOpcional) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  
  var colA = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  var colADisp = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
  var idNorm = String(idBuscado || '').trim().toLowerCase();

  for (var i = 0; i < colA.length; i++) {
    var val = String(colA[i][0] || '').trim().toLowerCase();
    var valD = String(colADisp[i][0] || '').trim().toLowerCase();
    if (val === idNorm || valD === idNorm) {
      return i + 2;
    }
  }

  if (facturaOpcional) {
    var factNorm = String(facturaOpcional).trim().toLowerCase();
    var colF = sheet.getRange(2, 6, lastRow - 1, 1).getValues();
    for (var j = 0; j < colF.length; j++) {
      if (String(colF[j][0] || '').trim().toLowerCase() === factNorm) {
        return j + 2;
      }
    }
  }

  return -1;
}

function obtenerSiguienteFilaVacia(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return 2;
  return lastRow + 1;
}
