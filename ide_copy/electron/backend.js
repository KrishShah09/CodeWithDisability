const path = require("path");
const fs = require("fs");
const { spawn } = require("child_process");
const { app } = require("electron");

// System paths for different languages
const JAVA_PATH = "C:\\Program Files\\Java\\jdk-22\\bin";
const MINGW_PATH = "C:\\MinGW\\bin"; // Ensure MinGW is installed
const PYTHON_PATH = "C:\\Python312";
const PYTHON_SCRIPTS = "C:\\Python312\\Scripts";

// Add these paths to the system PATH
process.env.PATH = `${JAVA_PATH};${MINGW_PATH};${PYTHON_PATH};${PYTHON_SCRIPTS};${process.env.PATH}`;

// Update compiler paths
const GCC_PATH = path.join(MINGW_PATH, "gcc.exe");
const GPP_PATH = path.join(MINGW_PATH, "g++.exe");

// Verify compiler existence
if (!fs.existsSync(GCC_PATH) || !fs.existsSync(GPP_PATH)) {
  console.error("⚠️ C/C++ compiler not found at:", MINGW_PATH);
}

const FILES_DIR = app.isPackaged
  ? path.join(app.getPath("documents"), "IDE_FILES", "files")
  : path.join(__dirname, "..", "public", "files");

// Temp files for different languages
const TEMP_FILES = {
  java: path.join(FILES_DIR, "temp.java"),
  c: path.join(FILES_DIR, "temp.c"),
  cpp: path.join(FILES_DIR, "temp.cpp"),
  python: path.join(FILES_DIR, "temp.py"),
};

let currentProcess = null;

function runCode(code, language) {
  return new Promise((resolve, reject) => {
    try {
      console.log("🚀 Running code for language:", language);

      if (currentProcess) {
        currentProcess.kill();
      }

      if (!fs.existsSync(FILES_DIR)) {
        fs.mkdirSync(FILES_DIR, { recursive: true });
      }

      const tempFile = TEMP_FILES[language];
      fs.writeFileSync(tempFile, code, "utf8");
      console.log("📝 Code written to temp file:", tempFile);

      let processOptions;

      switch (language) {
        case "java":
          processOptions = ["java", [tempFile]];
          break;

        case "python":
          processOptions = ["python", [tempFile]];
          break;

        case "c":
          const exePathC = tempFile.replace(".c", ".exe");
          console.log("🔨 Compiling C code with GCC...");
          const compileC = spawn(GCC_PATH, [tempFile, "-o", exePathC]);

          compileC.stderr.on("data", (data) => {
            console.error("❌ C Compilation error:", data.toString());
          });

          compileC.on("close", (compileCode) => {
            console.log("📊 C Compilation exit code:", compileCode);
            if (compileCode === 0) {
              console.log("✅ C Compilation successful, running executable...");
              currentProcess = spawn(exePathC, []);
              captureProcessOutput(currentProcess, resolve, reject);
            } else {
              reject(
                "C Compilation failed. Check compiler installation and code syntax."
              );
            }
          });
          return; // Stop further execution

        case "cpp":
          const exePathCpp = tempFile.replace(".cpp", ".exe");
          console.log("🔨 Compiling C++ code with G++...");
          const compileCpp = spawn(GPP_PATH, [tempFile, "-o", exePathCpp]);

          compileCpp.stderr.on("data", (data) => {
            console.error("❌ C++ Compilation error:", data.toString());
          });

          compileCpp.on("close", (compileCode) => {
            console.log("📊 C++ Compilation exit code:", compileCode);
            if (compileCode === 0) {
              console.log(
                "✅ C++ Compilation successful, running executable..."
              );
              currentProcess = spawn(exePathCpp, []);
              captureProcessOutput(currentProcess, resolve, reject);
            } else {
              reject(
                "C++ Compilation failed. Check compiler installation and code syntax."
              );
            }
          });
          return; // Stop further execution

        default:
          reject("Unsupported language");
          return;
      }

      currentProcess = spawn(...processOptions);
      captureProcessOutput(currentProcess, resolve, reject);
    } catch (error) {
      console.error("❌ Execution error:", error);
      reject(error.message);
    }
  });
}

function captureProcessOutput(proc, resolve, reject) {
  let outputBuffer = "";

  proc.stdout.on("data", (data) => {
    const output = data.toString();
    console.log("Process output:", output);
    outputBuffer += output;
  });

  proc.stderr.on("data", (data) => {
    const errorMsg = data.toString();
    console.error("Process error:", errorMsg);
    reject(errorMsg);
  });

  proc.on("close", (code) => {
    if (code === 0) {
      resolve(outputBuffer);
    }
  });

  proc.on("error", (error) => {
    console.error("Execution error:", error);
    reject(error.message);
  });
}

function handleInput(input) {
  return new Promise((resolve, reject) => {
    if (!currentProcess) {
      reject("No active process");
      return;
    }

    console.log("Sending input to process:", input);

    let outputBuffer = "";
    const dataHandler = (data) => {
      const output = data.toString();
      console.log("Process response:", output);
      outputBuffer += output;
    };

    currentProcess.stdout.on("data", dataHandler);
    currentProcess.stdin.write(input + "\n");

    setTimeout(() => {
      currentProcess.stdout.removeListener("data", dataHandler);
      resolve(outputBuffer);
    }, 100);
  });
}

module.exports = { runCode, handleInput };
