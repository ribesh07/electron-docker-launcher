interface Window {
  docker: {
    start: () => Promise<string>;
    stop: () => Promise<string>;
    status: () => Promise<string>;
    statusAll: () => Promise<{ name: string; status: string }[]>;
    onLogs: (callback: (data: { container: string; line: string }) => void) => void;
    logs: (container: string) => void;
    update : () => Promise<void>;
  };
}
