import { app, BrowserWindow, dialog } from "electron";
import { createServer } from "node:net";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const APP_NAME = "EDGE";
const SERVER_HOST = "127.0.0.1";
const STARTUP_TIMEOUT_MS = 30_000;

app.setName(APP_NAME);
app.setAppUserModelId("com.edge.desktop");
app.setPath("userData", join(app.getPath("appData"), APP_NAME));

let mainWindow;
let serverPort;

function reservePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(0, SERVER_HOST, () => {
      const address = probe.address();
      if (!address || typeof address === "string") {
        probe.close();
        reject(new Error("Could not reserve a local server port."));
        return;
      }
      const { port } = address;
      probe.close((error) => (error ? reject(error) : resolve(port)));
    });
  });
}

async function waitForServer(url) {
  const startedAt = Date.now();
  let lastError;
  while (Date.now() - startedAt < STARTUP_TIMEOUT_MS) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1_500) });
      if (response.ok || response.status < 500) return;
      lastError = new Error(`Local server returned HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`EDGE local server did not start in time. ${lastError?.message ?? ""}`);
}

async function startLocalServer() {
  serverPort = await reservePort();
  const userData = app.getPath("userData");

  // Shortcuts may launch Electron with an unrelated working directory.
  // Nitro resolves runtime assets from the application root.
  process.chdir(app.getAppPath());
  process.env.NODE_ENV = "production";

  // These are runtime settings, not build-time secrets. No remote database,
  // account broker, or internet connection is required for local workflows.
  process.env.EDGE_DATA_DIR = userData;
  process.env.VITE_AUTH_ENABLED = "false";
  process.env.EDGE_DESKTOP = "1";
  process.env.NITRO_HOST = SERVER_HOST;
  process.env.HOST = SERVER_HOST;
  process.env.NITRO_PORT = String(serverPort);
  process.env.PORT = String(serverPort);
  delete process.env.DATABASE_URL;

  const serverEntry = join(app.getAppPath(), ".output", "server", "index.mjs");
  await import(pathToFileURL(serverEntry).href);
  const url = `http://${SERVER_HOST}:${serverPort}`;
  await waitForServer(url);
  return url;
}

function createMainWindow(url) {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 1024,
    minHeight: 700,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: "#F6F5F0",
    title: APP_NAME,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  mainWindow.webContents.on("will-navigate", (event, targetUrl) => {
    const target = new URL(targetUrl);
    if (target.hostname !== SERVER_HOST || target.port !== String(serverPort)) {
      event.preventDefault();
    }
  });
  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
  void mainWindow.loadURL(url);
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      const url = await startLocalServer();
      createMainWindow(url);
    } catch (error) {
      console.error("[EDGE] Startup failed:", error);
      await dialog.showMessageBox({
        type: "error",
        title: "EDGE could not start",
        message: "EDGE could not start its local application server.",
        detail: error?.stack ?? String(error),
      });
      app.quit();
    }
  });
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0 && serverPort) {
    createMainWindow(`http://${SERVER_HOST}:${serverPort}`);
  }
});
