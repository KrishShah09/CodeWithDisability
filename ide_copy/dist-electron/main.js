"use strict";
const { app, BrowserWindow, ipcMain } = require("electron");
const fs = require("fs");
const path = require("path");
const { runCode, handleInput } = require("./backend");
const { spawn } = require("child_process");
let pythonProcess = null;
let electronSquirrelStartup = false;
try {
  electronSquirrelStartup = require("electron-squirrel-startup");
} catch (error) {
  console.log("Electron Squirrel Startup not found");
}
function startPythonScript() {
  const scriptPath = path.join(__dirname, "..", "model", "ipd.py");
  console.log("🚀 Starting Python script:", {
    path: scriptPath,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
  pythonProcess = spawn("python", [scriptPath]);
  pythonProcess.stdout.on("data", (data) => {
    const output = data.toString().trim();
    console.log("🎙️ Raw Python output:", output);
    BrowserWindow.getAllWindows().forEach((win) => {
      win.webContents.send("python-output", output);
    });
    if (output.startsWith("MODE_CHANGE:")) {
      BrowserWindow.getAllWindows().forEach((win) => {
        win.webContents.send("python-mode-change", output);
      });
    }
  });
  pythonProcess.stderr.on("data", (data) => {
    const debugMessage = "🔍 Debug: " + data.toString();
    console.log(debugMessage);
    BrowserWindow.getAllWindows().forEach((win) => {
      win.webContents.send("python-output", debugMessage);
    });
  });
  pythonProcess.on("close", (code) => {
    console.log("👋 Python process closed:", {
      code,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
}
function createWindow() {
  const win = new BrowserWindow({
    title: "IDE",
    frame: true,
    icon: app.isPackaged ? path.join(process.resourcesPath, "bin/public", "vite.svg") : path.join(__dirname, "..", "public", "vite.svg"),
    // Development path restored
    width: 1e3,
    height: 500,
    maxWidth: 2e3,
    maxHeight: 1e3,
    minWidth: 1e3,
    minHeight: 500,
    backgroundColor: "white",
    webPreferences: {
      nodeIntegration: false,
      worldSafeExecution: true,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js")
    }
  });
  win.maximize();
  win.loadURL(
    app.isPackaged ? `file://${path.join(__dirname, "..", "dist", "index.html")}` : "http://localhost:3000"
    // Changed from 5173 to 3000
  );
  win.webContents.openDevTools();
  startPythonScript();
}
ipcMain.handle("compile-code", async (event, code, fileName) => {
  if (!code) return "No code provided";
  try {
    const fileExtension = fileName.split(".").pop().toLowerCase();
    const language = fileExtension === "py" ? "python" : fileExtension === "java" ? "java" : fileExtension === "c" || fileExtension === "cpp" ? "cpp" : "cpp";
    const output = await runCode(code, language);
    return output;
  } catch (error) {
    console.error("Compilation error:", error);
    return `Compilation Error: ${error}
Please check the compiler installation.`;
  }
});
ipcMain.handle("user-input", async (event, input) => {
  console.log("Received user input:", input);
  try {
    const output = await handleInput(input);
    return output;
  } catch (error) {
    console.error("Input error:", error);
    return `Input Error: ${error.message}`;
  }
});
ipcMain.handle("get-goco-files", async () => {
  const directoryPath = app.isPackaged ? path.join(app.getPath("documents"), "GOCO FILES", "files") : path.join(__dirname, "..", "public", "files");
  try {
    const files = fs.readdirSync(directoryPath).filter(
      (file) => file.endsWith(".goco") || file.endsWith(".java") || file.endsWith(".py") || file.endsWith(".cpp") || file.endsWith(".c")
    );
    return files;
  } catch (error) {
    console.error("Error reading files:", error);
    return [];
  }
});
ipcMain.handle("read-file", async (_, fileName) => {
  const filePath = app.isPackaged ? path.join(app.getPath("documents"), "GOCO FILES", "files", fileName) : path.join(__dirname, "..", "public", "files", fileName);
  try {
    return fs.readFileSync(filePath, "utf-8");
  } catch (error) {
    console.error("Error reading file:", error);
    return "";
  }
});
ipcMain.handle("create-file", async (_, fileName) => {
  const filePath = app.isPackaged ? path.join(app.getPath("documents"), "GOCO FILES", "files", fileName) : path.join(__dirname, "..", "public", "files", fileName);
  try {
    if (fs.existsSync(filePath)) {
      throw new Error("File already exists");
    }
    fs.writeFileSync(filePath, "");
    return true;
  } catch (error) {
    console.error("Error creating file:", error);
    throw error;
  }
});
ipcMain.handle("write-file", async (_, fileName, content) => {
  const filePath = app.isPackaged ? path.join(app.getPath("documents"), "GOCO FILES", "files", fileName) : path.join(__dirname, "..", "public", "files", fileName);
  try {
    fs.writeFileSync(filePath, content, "utf-8");
    return true;
  } catch (error) {
    console.error("Error writing to file:", error);
    throw error;
  }
});
ipcMain.handle("python-command", async (event, command) => {
  if (pythonProcess && pythonProcess.stdin) {
    pythonProcess.stdin.write(command + "\n");
    return true;
  }
  return false;
});
function createAppDirectories() {
  if (app.isPackaged) {
    const userDir = path.join(app.getPath("documents"), "GOCO FILES", "files");
    if (!fs.existsSync(userDir)) {
      fs.mkdirSync(userDir, { recursive: true });
    }
  }
}
app.whenReady().then(() => {
  createAppDirectories();
  createWindow();
});
app.on("window-all-closed", () => {
  if (pythonProcess) {
    pythonProcess.kill();
  }
  if (process.platform !== "darwin") {
    app.quit();
  }
});
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
