import React, { useState, useEffect } from "react";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import CodeEditor from "./components/CodeEditor";
import OutputScreen from "./components/OutputScreen";
import Celebration from "./components/Celebration";
import { useCodeEditor } from "./hooks/useCodeEditor";
import { ThemeProvider } from "./contexts/ThemeContext";
import { useTheme } from "./contexts/ThemeContext";
import "./styles/IDE.css";
import "regenerator-runtime/runtime";

const IDEContent = () => {
  const [isVerticalLayout, setIsVerticalLayout] = useState(true);
  const [activeTab, setActiveTab] = useState("editor");
  const [output, setOutput] = useState("");
  const [showCelebration, setShowCelebration] = useState(false);
  const [currentFileName, setCurrentFileName] = useState("main.goco");
  const [isDebugMode, setIsDebugMode] = useState(false);
  const { theme, setCurrentTheme } = useTheme();
  const [isSidebarVisible, setIsSidebarVisible] = useState(true);

  const {
    code,
    setCode,
    lines,
    textareaRef,
    handleInputChange,
    handleKeyDown,
  } = useCodeEditor();

  useEffect(() => {
    if (localStorage.getItem("theme")) {
      setCurrentTheme(localStorage.getItem("theme"));
    }
  }, []);

  useEffect(() => {
    const runCodeHandler = () => handleRun();
    const toggleSidebarHandler = () => setIsSidebarVisible((prev) => !prev);
    const createFileHandler = () =>
      window.dispatchEvent(new CustomEvent("openFileModal"));

    window.addEventListener("runCode", runCodeHandler);
    window.addEventListener("toggleSidebar", toggleSidebarHandler);
    window.addEventListener("createFile", createFileHandler);

    const startListeningHandler = () =>
      window.dispatchEvent(new CustomEvent("startListening"));
    const insertBodyHandler = () =>
      handleVoiceInput("#include<stdio.h>\n\nvoid main() {\n");
    const insertEndHandler = () => handleVoiceInput("}\n");
    const insertBracketOpenHandler = () => handleVoiceInput("(");
    const insertBracketCloseHandler = () => handleVoiceInput(")");
    const insertCurlyOpenHandler = () => handleVoiceInput("{");
    const insertCurlyCloseHandler = () => handleVoiceInput("}");
    const insertSemicolonHandler = () => handleVoiceInput(";");
    const insertNewLineHandler = () => handleVoiceInput("\n");

    window.addEventListener("startListening", startListeningHandler);
    window.addEventListener("insertBody", insertBodyHandler);
    window.addEventListener("insertEnd", insertEndHandler);
    window.addEventListener("insertBracketOpen", insertBracketOpenHandler);
    window.addEventListener("insertBracketClose", insertBracketCloseHandler);
    window.addEventListener("insertCurlyOpen", insertCurlyOpenHandler);
    window.addEventListener("insertCurlyClose", insertCurlyCloseHandler);
    window.addEventListener("insertSemicolon", insertSemicolonHandler);
    window.addEventListener("insertNewLine", insertNewLineHandler);

    return () => {
      window.removeEventListener("runCode", runCodeHandler);
      window.removeEventListener("toggleSidebar", toggleSidebarHandler);
      window.removeEventListener("createFile", createFileHandler);
      window.removeEventListener("startListening", startListeningHandler);
      window.removeEventListener("insertBody", insertBodyHandler);
      window.removeEventListener("insertEnd", insertEndHandler);
      window.removeEventListener("insertBracketOpen", insertBracketOpenHandler);
      window.removeEventListener(
        "insertBracketClose",
        insertBracketCloseHandler
      );
      window.removeEventListener("insertCurlyOpen", insertCurlyOpenHandler);
      window.removeEventListener("insertCurlyClose", insertCurlyCloseHandler);
      window.removeEventListener("insertSemicolon", insertSemicolonHandler);
      window.removeEventListener("insertNewLine", insertNewLineHandler);
    };
  }, []);

  useEffect(() => {
    const handlePythonOutput = (event, output) => {
      console.log("🎤 Voice Processing:", {
        rawOutput: output,
        timestamp: new Date().toISOString(),
      });

      if (output.includes("Command matched:")) {
        const command = output.split("Command matched:")[1].trim();

        // Special handling for run command
        if (command === "RUN_CODE_COMMAND") {
          console.log("🏃‍♂️ Run command detected");
          if (code && code.trim()) {
            // Check if there's code to run
            console.log("Executing code...");
            handleRun();
          } else {
            console.log("No code to run");
            setOutput("No code to run. Please add some code first.");
          }
          return;
        }

        // Handle other code snippets
        console.log("🎯 Command Match Found:", {
          snippet: command,
          cursor: textareaRef.current?.selectionStart,
        });

        setCode((prevCode) => {
          const cursorPosition =
            textareaRef.current?.selectionStart || prevCode.length;
          const beforeCursor = prevCode.substring(0, cursorPosition);
          const afterCursor = prevCode.substring(cursorPosition);
          const newCode = beforeCursor + command + afterCursor;

          console.log("📝 Code Update:", {
            before: beforeCursor.slice(-20),
            snippet: command,
            after: afterCursor.slice(0, 20),
            cursorPos: cursorPosition,
          });

          return newCode;
        });
      }
    };

    console.log("🔄 Setting up Python output listener");

    if (window.electronAPI) {
      window.electronAPI.onPythonOutput(handlePythonOutput);
    } else {
      console.warn("⚠️ Electron API not available for voice commands");
    }

    return () => {
      console.log("🔚 Cleaning up Python output listener");
      if (window.electronAPI) {
        window.electronAPI.removePythonListener();
      }
    };
  }, []);

  const handleRun = async () => {
    if (!window.electronAPI) {
      setOutput("Error: Electron API not available");
      return;
    }

    if (!code || !code.trim()) {
      setOutput("No code provided. Please add some code first.");
      return;
    }

    setOutput("Compiling...");

    try {
      console.log("🚀 Sending code to compiler:", {
        code,
        fileName: currentFileName,
        length: code.length,
      });

      const result = await window.electronAPI.compileCode(
        code,
        currentFileName
      );
      console.log("✅ Received result:", result);
      setOutput(result);
    } catch (error) {
      console.error("❌ Compilation failed:", error);
      setOutput(`Compilation failed:\n${error.message}`);
    }
  };

  const handleDebug = () => {
    setIsDebugMode(true);
    console.log("Debug mode activated");
  };

  const handleBackToOutput = () => {
    setIsDebugMode(false);
    console.log("Back to output mode");
  };

  const handleUserInput = async (input) => {
    if (!window.electronAPI) {
      throw new Error("Electron API not found!");
    }

    try {
      const result = await window.electronAPI.sendUserInput(input);
      return result;
    } catch (error) {
      console.error("Input error:", error);
      throw error;
    }
  };

  const handleSave = async () => {
    if (!currentFileName) {
      console.error("No file selected to save.");
      return;
    }

    if (!window.electronAPI) {
      console.error("Electron API not available");
      return;
    }

    try {
      await window.electronAPI.writeFile(currentFileName, code);
      console.log("File saved successfully:", currentFileName);
    } catch (error) {
      console.error("Failed to save file:", error);
    }
  };

  const handleVoiceInput = (voiceText) => {
    console.log("Voice input received:", voiceText); // Debug log
    setCode((prevCode) => {
      const cursorPosition =
        textareaRef.current?.selectionStart || prevCode.length;
      const beforeCursor = prevCode.substring(0, cursorPosition);
      const afterCursor = prevCode.substring(cursorPosition);

      // Add appropriate spacing
      let newText = voiceText;
      if (!beforeCursor.endsWith(" ") && !voiceText.startsWith("\n")) {
        newText = " " + newText;
      }
      if (!voiceText.endsWith(" ") && !voiceText.endsWith("\n")) {
        newText = newText + " ";
      }

      return beforeCursor + newText + afterCursor;
    });
  };

  return (
    <div
      className="ide-container"
      style={{
        background: `linear-gradient(to bottom, ${
          theme?.background?.from || "#ffffff"
        }, ${theme?.background?.to || "#f0f0f0"})`,
      }}
    >
      <Navbar
        isVerticalLayout={isVerticalLayout}
        setIsVerticalLayout={setIsVerticalLayout}
        onVoiceInput={handleVoiceInput}
      />

      <div className="ide-content">
        {isSidebarVisible && (
          <Sidebar
            isVerticalLayout={true}
            setCode={setCode}
            setCurrentFileName={setCurrentFileName}
          />
        )}

        <div className="main-content">
          <div className="editor-output-container">
            <div
              className={`editor-output-flex ${
                isVerticalLayout ? "vertical" : "horizontal"
              }`}
            >
              <CodeEditor
                code={code}
                lines={lines}
                handleInputChange={handleInputChange}
                handleKeyDown={handleKeyDown}
                handleRun={handleRun}
                handleSave={handleSave}
                textareaRef={textareaRef}
                currentFileName={currentFileName}
                handleDebug={handleDebug}
              />

              <OutputScreen output={output} onUserInput={handleUserInput} />
            </div>
          </div>
        </div>
      </div>

      {showCelebration && <Celebration />}
    </div>
  );
};

const IDE = () => {
  return (
    <ThemeProvider>
      <IDEContent />
    </ThemeProvider>
  );
};

export default IDE;
