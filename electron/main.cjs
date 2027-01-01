const { app, BrowserWindow, ipcMain, shell } = require("electron");
const path = require("path");

const GITHUB_RELEASES =
  "https://github.com/bbd976/Suivi_logement_update/releases/latest";

let mainWindow;
let updateAvailable = false;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    title: "Suivi logement",
    backgroundColor: "#f5f8fc",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (app.isPackaged) {
    mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  } else {
    mainWindow.loadURL("http://localhost:5174");
  }
}

async function checkForUpdate() {
  try {
    const response = await fetch(
      "https://api.github.com/repos/bbd976/Suivi_logement_update/releases/latest"
    );

    if (!response.ok) return;

    const release = await response.json();

    if (!release.tag_name) return;

    const latestVersion = release.tag_name.replace(/^v/, "");
    const currentVersion = app.getVersion();

    if (
      latestVersion !== currentVersion &&
      !updateAvailable &&
      mainWindow &&
      !mainWindow.isDestroyed()
    ) {
      updateAvailable = true;
      mainWindow.webContents.send("update-available", latestVersion);
    }
  } catch (error) {
    console.error("Vérification de mise à jour impossible :", error);
  }
}

ipcMain.on("open-update-download", () => {
  shell.openExternal(GITHUB_RELEASES);
});

app.whenReady().then(() => {
  createWindow();

  if (app.isPackaged) {
    setTimeout(checkForUpdate, 5000);
    setInterval(checkForUpdate, 5 * 60 * 1000);
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});