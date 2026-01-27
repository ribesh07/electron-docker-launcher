const { app, BrowserWindow, ipcMain } = require("electron");
const { exec } = require("child_process");
const { spawn } = require("child_process");
const path = require("path");

function createWindow() {
  const win = new BrowserWindow({
    width: 900,
    height: 600,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
    },
  });

  //for devtools
  // win.webContents.openDevTools();


  win.loadURL("http://localhost:5173");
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

  const child = spawn("docker", ["logs", "-f", "--tail", "50", container]);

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
   const composeDir = path.join(__dirname, "..", "docker");

  const child = spawn(
    "docker",
    ["compose", "pull"],
    {
      cwd: composeDir,   // 🔥 THIS IS THE KEY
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
    exec(cmd, { cwd: "./docker" }, (err, stdout, stderr) => {
      if (err) reject(stderr);
      else resolve(stdout);
    });
  });
}

app.whenReady().then(createWindow);
