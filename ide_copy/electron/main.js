const { app, BrowserWindow, ipcMain } = require("electron");
const fs = require("fs");
const path = require("path");
const { runCode, handleInput } = require("./backend"); // Update this line to use runCode instead of runJavaCCCompiler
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
    timestamp: new Date().toISOString(),
  });

  pythonProcess = spawn("python", [scriptPath]);

  pythonProcess.stdout.on("data", (data) => {
    const output = data.toString().trim();
    console.log("🎙️ Raw Python output:", output);
    
    // Always send to renderer first
    BrowserWindow.getAllWindows().forEach((win) => {
      win.webContents.send("python-output", output);
    });

    // Also handle mode changes if needed
    if (output.startsWith("MODE_CHANGE:")) {
      BrowserWindow.getAllWindows().forEach((win) => {
        win.webContents.send("python-mode-change", output);
      });
    }
  });

  // Log debug messages to console and send to renderer
  pythonProcess.stderr.on("data", (data) => {
    const debugMessage = "🔍 Debug: " + data.toString();
    console.log(debugMessage);
    // Send debug messages to renderer
    BrowserWindow.getAllWindows().forEach((win) => {
      win.webContents.send("python-output", debugMessage);
    });
  });

  pythonProcess.on("close", (code) => {
    console.log("👋 Python process closed:", {
      code,
      timestamp: new Date().toISOString(),
    });
  });
}

function createWindow() {
  const win = new BrowserWindow({
    title: "IDE",
    frame: true,
    icon: app.isPackaged
      ? path.join(process.resourcesPath, "bin/public", "vite.svg")
      : path.join(__dirname, "..", "public", "vite.svg"), // Development path restored

    width: 1000,
    height: 500,
    maxWidth: 2000,
    maxHeight: 1000,
    minWidth: 1000,
    minHeight: 500,
    backgroundColor: "white",
    webPreferences: {
      nodeIntegration: false,
      worldSafeExecution: true,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
    },
  });

  win.maximize();

  win.loadURL(
    app.isPackaged
      ? `file://${path.join(__dirname, "..", "dist", "index.html")}`
      : "http://localhost:3000"  // Changed from 5173 to 3000
  );

  win.webContents.openDevTools();
  startPythonScript();
}

// Handle compiling code
ipcMain.handle("compile-code", async (event, code, fileName) => {
  if (!code) return "No code provided";

  try {
    const fileExtension = fileName.split(".").pop().toLowerCase();
    const language =
      fileExtension === "py"
        ? "python"
        : fileExtension === "java"
        ? "java"
        : fileExtension === "c" || fileExtension === "cpp"
        ? "cpp"
        : "cpp";
    const output = await runCode(code, language);
    return output;
  } catch (error) {
    console.error("Compilation error:", error);
    return `Compilation Error: ${error}\nPlease check the compiler installation.`;
  }
});

// Handle user input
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

// Handle fetching files
ipcMain.handle("get-goco-files", async () => {
  const directoryPath = app.isPackaged
    ? path.join(app.getPath("documents"), "GOCO FILES", "files")
    : path.join(__dirname, "..", "public", "files");

  try {
    const files = fs
      .readdirSync(directoryPath)
      .filter(
        (file) =>
          file.endsWith(".goco") ||
          file.endsWith(".java") ||
          file.endsWith(".py") ||
          file.endsWith(".cpp") ||
          file.endsWith(".c")
      );
    return files;
  } catch (error) {
    console.error("Error reading files:", error);
    return [];
  }
});

// Handle reading a .goco file
ipcMain.handle("read-file", async (_, fileName) => {
  const filePath = app.isPackaged
    ? path.join(app.getPath("documents"), "GOCO FILES", "files", fileName) // ✅ User-writable
    : path.join(__dirname, "..", "public", "files", fileName); // Dev path
  try {
    return fs.readFileSync(filePath, "utf-8");
  } catch (error) {
    console.error("Error reading file:", error);
    return "";
  }
});

// Handle creating a .goco file
ipcMain.handle("create-file", async (_, fileName) => {
  const filePath = app.isPackaged
    ? path.join(app.getPath("documents"), "GOCO FILES", "files", fileName) // ✅ User-writable
    : path.join(__dirname, "..", "public", "files", fileName); // Dev path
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

// Handle writing to a .goco file
ipcMain.handle("write-file", async (_, fileName, content) => {
  const filePath = app.isPackaged
    ? path.join(app.getPath("documents"), "GOCO FILES", "files", fileName) // ✅ User-writable
    : path.join(__dirname, "..", "public", "files", fileName); // Dev path
  try {
    fs.writeFileSync(filePath, content, "utf-8");
    return true;
  } catch (error) {
    console.error("Error writing to file:", error);
    throw error;
  }
});

// Add new IPC handlers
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
      fs.mkdirSync(userDir, { recursive: true }); // Creates dir if missing
    }
  }
}

// Update app startup
app.whenReady().then(() => {
  createAppDirectories(); // ⚠️ Must run first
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
