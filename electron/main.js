const { app, BrowserWindow, ipcMain } = require("electron");
const { exec } = require("child_process");
const path = require("path");

function createWindow() {
  const win = new BrowserWindow({
    width: 900,
    height: 600,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
    },
  });

  win.loadURL("http://localhost:5173");
}

ipcMain.handle("docker:start", async () => {
  return execPromise("docker compose up ");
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

const { spawn } = require("child_process");

ipcMain.handle("docker:logs", (event, container) => {
  const child = spawn("docker", [
    "logs",
    "--tail",
    "100",
    "-f",
    container,
  ]);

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

  child.on("close", () => {
    event.sender.send("docker:logs:end", container);
  });
});

ipcMain.handle("docker:update", async () => {
  return execPromise("docker compose pull");
});



function execPromise(cmd) {
  return new Promise((resolve, reject) => {
    exec(cmd, { cwd: "./docker" }, (err, stdout, stderr) => {
      if (err) reject(stderr);
      else resolve(stdout);
    });
  });
}

app.whenReady().then(createWindow);
