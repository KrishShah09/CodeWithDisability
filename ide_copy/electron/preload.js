const { contextBridge, ipcRenderer } = require("electron");

// Remove previous api exposures and create a clean bridge
contextBridge.exposeInMainWorld("electronAPI", {
  compileCode: (code, fileName) =>
    ipcRenderer.invoke("compile-code", code, fileName),
  sendUserInput: (input) => ipcRenderer.invoke("user-input", input),
  getGocoFiles: () => ipcRenderer.invoke("get-goco-files"),
  readFile: (fileName) => ipcRenderer.invoke("read-file", fileName),
  createFile: (fileName) => ipcRenderer.invoke("create-file", fileName),
  writeFile: (fileName, content) =>
    ipcRenderer.invoke("write-file", fileName, content),
  sendPythonCommand: (command) => ipcRenderer.invoke("python-command", command),
  onPythonOutput: (callback) => ipcRenderer.on("python-output", callback),
  removePythonListener: () => ipcRenderer.removeAllListeners("python-output"),
  onPythonModeChange: (callback) => ipcRenderer.on("python-mode-change", callback),
  removeModeChangeListener: () => ipcRenderer.removeAllListeners("python-mode-change"),
});
