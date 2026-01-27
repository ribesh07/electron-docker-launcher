import { useEffect, useState } from "react";
import "./App.css";

type Status = "running" | "exited" | "stopped" | "unknown";
const SERVICES = [
  { name: "postgres", container: "postgres_db_js" },
  { name: "backend", container: "nest_backend" },
  { name: "frontend", container: "next_frontend" },
];


function App() {
  const [updating, setUpdating] = useState<boolean>(false);
  const [status, setStatus] = useState<Status>("unknown");
  const [logs, setLogs] = useState<string>("");
  const [pullLogs , setPullLogs] = useState<string>("");
  const [services, setServices] = useState<
  { name: string; status: string }[]
>([]);



const refresh = async () => {
  const s = await window.docker.statusAll();
  console.log(s);
  if (s.every((svc) => svc.status === "running")) {
    setStatus("running");
  } else if (s.every((svc) => svc.status === "exited")) {
    setStatus("exited");
  } else {
    setStatus("stopped");
  }
  setServices(s);
};

useEffect(() => {
  refresh();
  const t = setInterval(refresh, 3000);
  return () => clearInterval(t);
}, []);


useEffect(() => {
  if (!window.docker) return;

  // start log streams ONCE
  SERVICES.forEach((svc) => {
    window.docker.logs(svc.container);
  });

  // listen ONCE
  const unsubscribe = window.docker.onLogs((data: any) => {
    setLogs((prev) => prev + `[${data.container}] ${data.line}`);
  });

  // cleanup on unmount
  return () => {
    unsubscribe;
  };
}, [])




const pullUpdates = async () => {
  setPullLogs("");
  setUpdating(true);

  await window.docker.update();
};

useEffect(() => {
  if (!window.docker) return;

  window.docker.onUpdateLogs((line: string) => {
    setPullLogs((prev) => prev + line);
  });

  window.docker.onUpdateDone((msg: string) => {
    setPullLogs((prev) => prev + "\n" + msg);
    setUpdating(false);
  });
}, []);



  const run = async (action: "start" | "stop" | "status") => {
    try {
      const result = await window.docker[action]();

      if(action === 'stop'){
        setLogs('')
      }

      if (action === "status") {
        // setStatus(result.trim() as Status);
        alert(`Status: ${result.trim()}`);
      }
    } catch (e) {
     console.log(e);
      alert(`Error during ${action}`);
    }
  };

  const refreshStatus = async () => {
    try {
      const s = await window.docker.status();
        window.docker.onLogs((data : any) => {
    setLogs((prev) => prev + `[${data.container}] ${data.line}`);
  });
      setStatus(s.trim() as Status);
    } catch {
      setStatus("stopped");
    }
  };

  useEffect(() => {
    refreshStatus();
    const t = setInterval(refreshStatus, 3000);
    return () => clearInterval(t);
  }, []);

  
return (
  <div className="min-h-screen bg-gray-900 text-gray-100 flex items-center justify-center p-4">
    <div className="w-full max-w-3xl bg-gray-800 rounded-xl shadow-lg p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl ">Server Launcher</h1>
        <button
            disabled={updating && status === "running"}
            onClick={pullUpdates}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded disabled:opacity-50"
          >
            {updating ? "⬇ Pulling…" : "⬇ Pull Updates"}
          </button>
      </div>

      {/* Main Status */}
      <div className="flex items-center gap-2 mb-4">
        <span
          className={`h-3 w-3 rounded-full ${
            status === "running" ? "bg-green-500 shadow-[0_0_10px_#22c55e]" : "bg-red-500"
          }`}
        />
        <span className="text-sm font-medium">
          Overall Status: <span className="capitalize">{status}</span>
        </span>
      </div>

      {/* Services Status */}
      {services.length > 0 && (
        <div className="space-y-3 mb-6">
          {services.map((s) => (
            <div
              key={s.name}
              className="flex items-center justify-between bg-gray-700 p-3 rounded"
            >
              <span className="capitalize">{s.name}</span>
              <div className="flex items-center gap-2">
                <span
                  className={`h-3 w-3 rounded-full ${
                    s.status === "running" ? "bg-green-500" : "bg-red-500"
                  }`}
                />
                <span className="text-sm">{s.status}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Buttons */}
      <div className="flex py-8 gap-4 m-6">
        <button
          disabled={status === "running"}
          onClick={() => run("start")}
          className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          ▶ Start
        </button>

        <button
          disabled={status === "stopped" || status === "exited"}
          onClick={() => run("stop")}
          className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg transition"
        >
          ⏹ Stop
        </button>

        <button
          onClick={() => run("status")}
          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg transition"
        >
          🔄 Status
        </button>
      </div>

      {/* Logs */}
      <button 
        onClick={() => setLogs('')}
        className="mb-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg transition"
      >
        📄 Clear Logs
      </button>
      <div className="max-h-102 overflow-auto">
      <pre className="bg-black text-green-400 font-mono text-xs rounded-lg p-3 h-64 overflow-auto">
        {logs || "Waiting for logs…"}
      </pre>

      </div>

      {pullLogs && (
        <>
          <h2 className="text-lg mt-6 mb-2">Pulling Updates Logs:</h2>
          <button onClick={
            ()=>setPullLogs('')
          }>Clear Logs</button>

          <pre className="bg-black text-yellow-400 font-mono text-xs rounded-lg p-3 h-48 overflow-auto">
            {pullLogs || "Waiting for update logs…"}
          </pre>
        </>
      )}

    </div>
  </div>
);

}

export default App;
