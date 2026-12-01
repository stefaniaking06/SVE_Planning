// ===== EXPORTAR A PDF (proceso principal) =====
// La interfaz manda el HTML del reporte (ver pdf.js) y aquí se convierte en PDF
// con printToPDF, que ya viene incluido en Electron. Luego se pregunta dónde guardarlo.

const { BrowserWindow, dialog, shell } = require('electron');
const fs = require('fs');

// Convierte un HTML a PDF usando una ventana oculta
async function generarPDF(html, { horizontal = false } = {}) {
  const ventana = new BrowserWindow({ show: false, webPreferences: { javascript: false } });
  try {
    await ventana.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
    return await ventana.webContents.printToPDF({
      pageSize: 'Letter',
      landscape: horizontal,
      printBackground: true,
      margins: { marginType: 'custom', top: 0.5, bottom: 0.5, left: 0.5, right: 0.5 }
    });
  } finally {
    ventana.destroy();
  }
}

function registrarExportarPDF(ipcMain) {
  ipcMain.handle('exportar-pdf', async (event, { html, nombreArchivo, horizontal }) => {
    const pdf = await generarPDF(html, { horizontal });

    const ventanaPadre = BrowserWindow.fromWebContents(event.sender);
    const { canceled, filePath } = await dialog.showSaveDialog(ventanaPadre, {
      title: 'Guardar PDF',
      defaultPath: nombreArchivo,
      filters: [{ name: 'PDF', extensions: ['pdf'] }]
    });
    if (canceled || !filePath) return { ok: false, cancelado: true };

    fs.writeFileSync(filePath, pdf);
    shell.openPath(filePath); // abrir el PDF para revisarlo
    return { ok: true, ruta: filePath };
  });
}

module.exports = { generarPDF, registrarExportarPDF };
