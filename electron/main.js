const { app, BrowserWindow, ipcMain } = require("electron");
const { exec } = require("child_process");
const { spawn } = require("child_process");
const path = require("path");

const dockerDir = path.join(app.getAppPath(), "docker");
const isDev = !app.isPackaged;
const preloadPath = path.join(
  app.getAppPath(),
  "electron/preload.js"
);

function createWindow() {
  const win = new BrowserWindow({
    width: 900,
    height: 600,
    webPreferences: {
    preload: preloadPath,
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true,
  },
  });

  //for devtools
  // win.webContents.openDevTools();


  if (isDev) {
    win.loadURL("http://localhost:5173");
    win.webContents.openDevTools();
  } else {
    win.loadFile(
      path.join(app.getAppPath(), "dist/index.html")
    );
  }

  // win.loadURL("http://localhost:5173");
}

ipcMain.handle("docker:start", async () => {
  return execPromise("docker compose up -d");
});

ipcMain.handle("docker:stop", async () => {
  return execPromise("docker compose down");
});

ipcMain.handle("docker:status", async () => {
  return execPromise("docker ps");
});

ipcMain.handle("docker:statusAll", async () => {
  const services = [
    { name: "postgres", container: "postgres_db_js" },
    { name: "backend", container: "nest_backend" },
    { name: "frontend", container: "next_frontend" },
  ];

  const results = [];

  for (const svc of services) {
    try {
      const status = await execPromise(
        `docker inspect -f "{{.State.Status}}" ${svc.container}`
      );
      results.push({
        name: svc.name,
        container: svc.container,
        status: status.trim(),
      });
    } catch {
      results.push({
        name: svc.name,
        container: svc.container,
        status: "stopped",
      });
    }
  }

  return results;
});


ipcMain.handle("docker:logs", (event, container) => {
  const { spawn } = require("child_process");

  const child = spawn("docker", ["logs", "-f", "--tail", "50", container] ,
   { shell: true,}
  );

  child.stdout.on("data", (data) => {
    event.sender.send("docker:logs:data", {
      container,
      line: data.toString(),
    });
  });

  child.stderr.on("data", (data) => {
    event.sender.send("docker:logs:data", {
      container,
      line: data.toString(),
    });
  });
});



ipcMain.handle("docker:update", (event) => {

  const child = spawn(
    "docker",
    ["compose", "pull"],
    {
      cwd: dockerDir,  
      shell: true,
    }
  );

  child.stdout.on("data", (data) => {
    event.sender.send("docker:update:log", data.toString());
  });

  child.stderr.on("data", (data) => {
    event.sender.send("docker:update:log", data.toString());
  });

  child.on("close", (code) => {
    event.sender.send(
      "docker:update:done",
      code === 0 ? "✅ Pull complete" : "❌ Pull failed"
    );
  });
});




function execPromise(cmd) {
  return new Promise((resolve, reject) => {
    exec(cmd, { cwd: dockerDir, shell: true }, (err, stdout, stderr) => {
      if (err) reject(stderr);
      else resolve(stdout);
    });
  });
}

app.whenReady().then(createWindow);
// app.whenReady().then(async () => {
//   try {
//     await execPromise("docker compose up -d");
//   } catch {}
//   createWindow();
// });


app.on("before-quit", () => {
  exec("docker compose down", {
    cwd: dockerDir,
    shell: true,
    windowsHide: true,
  });
});
