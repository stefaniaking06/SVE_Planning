const { app, BrowserWindow, ipcMain } = require('electron');

let ventanaLogin;
let ventanaMapa;

const crearVentanaLogin = () => {
  ventanaLogin = new BrowserWindow({
    width: 1200,
    height: 800,
    resizable: false,
    frame: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true
    }
  });

  ventanaLogin.loadFile('index.html');
  
  // Manejar cuando se cierra la ventana de login
  ventanaLogin.on('closed', () => {
    ventanaLogin = null;
  });
};

// Función para crear la ventana del mapa
const crearVentanaMapa = () => {
  ventanaMapa = new BrowserWindow({
    width: 1200,
    height: 800,
    frame: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true
    }
  });

  ventanaMapa.loadFile('mapa.html');
  
  // Opcional: cerrar la ventana de login cuando se abre el mapa
  if (ventanaLogin) {
    ventanaLogin.close();
  }
  
  ventanaMapa.on('closed', () => {
    ventanaMapa = null;
  });
};

// Escuchar el evento 'abrir-mapa' desde renderer.js
ipcMain.on('abrir-mapa', () => {
  crearVentanaMapa();
});

app.whenReady().then(() => {
  // ===== BASE DE DATOS =====
  // La interfaz pide datos con ipcRenderer.sendSync('bd', accion, datos) (ver bd-cliente.js)
  const { acciones, rutaBD } = require('./db');
  console.log('Base de datos:', rutaBD);

  ipcMain.on('bd', (event, accion, datos) => {
    try {
      if (!acciones[accion]) throw new Error(`Acción desconocida: ${accion}`);
      event.returnValue = { ok: true, datos: acciones[accion](datos || {}) };
    } catch (error) {
      console.error(`Error en BD (${accion}):`, error.message);
      event.returnValue = { ok: false, error: error.message };
    }
  });

  // ===== EXPORTAR A PDF ===== (ver pdf-main.js y pdf.js)
  require('./pdf-main').registrarExportarPDF(ipcMain);

  crearVentanaLogin();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});