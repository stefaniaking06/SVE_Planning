// ===== EXPORTAR A PDF (lado de la interfaz) =====
// Arma un reporte en HTML con los colores de la paleta y se lo pasa
// al proceso principal (pdf-main.js), que lo convierte en PDF.

const { ipcRenderer: ipcPDF } = require('electron');

function escaparPDF(texto) {
    return String(texto ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/*
  opciones = {
    titulo:    'Lista de Asistencia',
    subtitulo: 'Fecha: 2026-12-01',
    resumen:   [['Presentes', 5], ['Ausentes', 1]],
    columnas:  ['#', 'Nombre', 'Estado'],
    filas:     [{ celdas: [1, 'Ana', 'Presente'], estado: 'presente' }]   // estado: presente | ausente | pendiente (opcional)
  }
*/
function construirHTMLReporte({ titulo, subtitulo = '', resumen = [], columnas, filas }) {
    const generado = new Date().toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' });

    const resumenHTML = resumen.map(([etiqueta, valor]) =>
        `<div class="dato"><strong>${escaparPDF(valor)}</strong><span>${escaparPDF(etiqueta)}</span></div>`).join('');

    const filasHTML = filas.map(f => `<tr class="${f.estado || ''}">${f.celdas.map(c => `<td>${escaparPDF(c)}</td>`).join('')}</tr>`).join('');

    return `<!DOCTYPE html>
<html lang="es"><head><meta charset="UTF-8">
<style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #395886; font-size: 11px; }
    .encabezado { background: linear-gradient(135deg, #395886, #638ECB); color: white; padding: 18px 22px; border-radius: 10px; }
    .encabezado h1 { font-size: 20px; }
    .encabezado p { margin-top: 4px; opacity: 0.9; font-size: 12px; }
    .resumen { display: flex; gap: 10px; margin: 14px 0; }
    .dato { flex: 1; background: #F0F3FA; border: 1px solid #D5DEEF; border-radius: 8px; padding: 8px 12px; }
    .dato strong { display: block; font-size: 16px; }
    .dato span { color: #638ECB; font-size: 10px; }
    table { width: 100%; border-collapse: collapse; }
    thead th { background: #D5DEEF; text-align: left; padding: 8px; font-size: 11px; }
    td { padding: 7px 8px; border-bottom: 1px solid #D5DEEF; }
    tr { page-break-inside: avoid; }
    tr.presente td:first-child { border-left: 4px solid #395886; }
    tr.ausente td { background: #FBEAEA; }
    tr.ausente td:first-child { border-left: 4px solid #C0392B; }
    tr.pendiente td { color: #638ECB; }
    tr.pendiente td:first-child { border-left: 4px solid #B1C9EF; }
    .pie { margin-top: 14px; font-size: 9px; color: #8AAEE0; text-align: right; }
</style></head>
<body>
    <div class="encabezado">
        <h1>SVE Planning · ${escaparPDF(titulo)}</h1>
        <p>${escaparPDF(subtitulo)}</p>
    </div>
    ${resumen.length ? `<div class="resumen">${resumenHTML}</div>` : ''}
    <table>
        <thead><tr>${columnas.map(c => `<th>${escaparPDF(c)}</th>`).join('')}</tr></thead>
        <tbody>${filasHTML}</tbody>
    </table>
    <p class="pie">Generado el ${escaparPDF(generado)}</p>
</body></html>`;
}

async function exportarPDF(opciones, nombreArchivo, horizontal = false) {
    try {
        const html = construirHTMLReporte(opciones);
        const resultado = await ipcPDF.invoke('exportar-pdf', { html, nombreArchivo, horizontal });
        if (resultado.ok) alert(`PDF guardado en:\n${resultado.ruta}`);
    } catch (error) {
        console.error('Error al exportar PDF:', error);
        alert('No se pudo generar el PDF: ' + error.message);
    }
}

window.construirHTMLReporte = construirHTMLReporte;
window.exportarPDF = exportarPDF;

console.log('pdf.js cargado');
