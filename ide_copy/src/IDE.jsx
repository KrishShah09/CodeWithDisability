import React, { useState, useEffect, useCallback } from "react";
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
  const { theme, setCurrentTheme, currentTheme } = useTheme(); // Add currentTheme here
  const [isSidebarVisible, setIsSidebarVisible] = useState(true);
  const [isCodeMode, setIsCodeMode] = useState(false);
  const [isFileModalOpen, setIsFileModalOpen] = useState(false);

  // Function to announce messages
  const announceMessage = (message) => {
    const speech = new SpeechSynthesisUtterance(message);
    window.speechSynthesis.speak(speech);
  };

  const {
    code,
    setCode,
    lines,
    textareaRef,
    handleInputChange,
    handleKeyDown,
  } = useCodeEditor();

  // Move handleVoiceInput definition before any useEffects
  const handleVoiceInput = useCallback((voiceText) => {
    console.log("Voice input received:", voiceText);
    setCode((prevCode) => {
      const cursorPosition =
        textareaRef.current?.selectionStart || prevCode.length;
      const beforeCursor = prevCode.substring(0, cursorPosition);
      const afterCursor = prevCode.substring(cursorPosition);

      let newText = voiceText;
      if (!beforeCursor.endsWith(" ") && !voiceText.startsWith("\n")) {
        newText = " " + newText;
      }
      if (!voiceText.endsWith(" ") && !voiceText.endsWith("\n")) {
        newText = newText + " ";
      }

      return beforeCursor + newText + afterCursor;
    });
  }, [textareaRef]);

  const handleRun = useCallback(async () => {
    console.log("HEyyy", code)
    if (!window.electronAPI) {
      setOutput("Error: Electron API not available");
      return;
    }

    if (!code || !code.trim()) {
      setOutput("No code provided. Please add some code first.");
      return;
    }

    setOutput("");
    setTimeout(() => {
      setOutput("Compiling...");
      announceMessage("Compiling and running code");
    }, 100);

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
      announceMessage("Compilation failed"); // Add error announcement
    }
  }, [code, currentFileName]); // Add dependencies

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
  }, [handleRun, handleVoiceInput]); // Add handleVoiceInput to dependencies

  // Add separate effect for mode changes
  useEffect(() => {
    if (!window.electronAPI) return;

    const handleModeChange = (event, output) => {
      if (output === "MODE_CHANGE:START_CODING") {
        setIsCodeMode(true);
        announceMessage("Coding mode activated");
      } else if (output === "MODE_CHANGE:STOP_CODING") {
        setIsCodeMode(false);
        announceMessage("Coding mode deactivated");
      }
    };

    window.electronAPI.onPythonModeChange(handleModeChange);
    return () => window.electronAPI.removeModeChangeListener();
  }, []);

  // Modify Python output handler useEffect
  useEffect(() => {
    if (!window.electronAPI) return;

    const handlePythonOutput = (event, output) => {
      if (output) {
        console.log("Debug from Python:", output);
        window.dispatchEvent(new CustomEvent("pythonDebug", { 
          detail: {
            time: new Date().toLocaleTimeString(),
            type: "debug",
            message: output
          }
        }));
      }

      if (output.includes("Command matched:")) {
        const command = output.split("Command matched:")[1].trim();
        
        switch (command) {
          case "TOGGLE_THEME_COMMAND":
            const newTheme = currentTheme === "light" ? "dark" : "light";
            setCurrentTheme(newTheme);
            localStorage.setItem("theme", newTheme);
            announceMessage(`Switched to ${newTheme} theme`);
            break;
          
          case "LIGHT_THEME_COMMAND":
            setCurrentTheme("light");
            localStorage.setItem("theme", "light");
            announceMessage("Switched to light theme");
            break;
          
          case "DARK_THEME_COMMAND":
            setCurrentTheme("dark");
            localStorage.setItem("theme", "dark");
            announceMessage("Switched to dark theme");
            break;
          
          case "TOGGLE_SIDEBAR_COMMAND":
            setIsSidebarVisible(prev => !prev);
            announceMessage("Toggling sidebar");
            break;
          
          case "RUN_CODE_COMMAND":
            console.log("Voice command: Running code");
            handleRun(); // Direct call to handleRun
            break;

          case "SAVE_FILE_COMMAND":
            handleSave();
            announceMessage("Saving file");
            break;

          case "TOGGLE_LAYOUT_COMMAND":
            setIsVerticalLayout(prev => !prev);
            announceMessage(`Switched to ${!isVerticalLayout ? 'vertical' : 'horizontal'} layout`);
            break;

          case "HORIZONTAL_LAYOUT_COMMAND":
            setIsVerticalLayout(false);
            announceMessage("Switched to horizontal layout");
            break;

          case "VERTICAL_LAYOUT_COMMAND":
            setIsVerticalLayout(true);
            announceMessage("Switched to vertical layout");
            break;

          case "NEW_FILE_COMMAND":
            setIsFileModalOpen(true); // Just open modal, voice input handled in Sidebar
            announceMessage("Enter file name");
            break;

          case "CLEAR_EDITOR_COMMAND":
            setCode("");
            announceMessage("Editor cleared");
            break;

          case "OPEN_FILE_COMMAND":
            window.dispatchEvent(new CustomEvent("startFileSelection"));
            announceMessage("Say the file name you want to open");
            break;

          default:
            // Handle Java-specific commands and other code inputs
            if (isCodeMode) {
              // if (command === "JAVA_MAIN_FUNCTION") {
              //   handleVoiceInput("public static void main(String[] args) {\n\n}");
              //   announceMessage("Inserted Java main function");
              // } else if (command.startsWith("JAVA_PRINT_")) {
              //   const textToPrint = command.replace("JAVA_PRINT_", "").trim();
              //   handleVoiceInput(`System.out.println("${textToPrint}");`);
              //   announceMessage(`Inserted print statement for: ${textToPrint}`);
              // } else if (!command.endsWith("_COMMAND")) {
              //   handleVoiceInput(command);
              //   announceMessage("Inserted code");
              // }
              handleVoiceInput(command);
              announceMessage("Inserted code");
            }
        }
      }
    };

    window.electronAPI.onPythonOutput(handlePythonOutput);
    return () => window.electronAPI.removePythonListener();
  }, [
    isCodeMode, 
    currentTheme, 
    setCurrentTheme, 
    isVerticalLayout, 
    handleRun,
    handleVoiceInput // Add handleVoiceInput to dependencies
  ]); 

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
            isFileModalOpen={isFileModalOpen}
            setIsFileModalOpen={setIsFileModalOpen}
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
