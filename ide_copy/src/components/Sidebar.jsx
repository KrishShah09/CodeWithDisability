import React, { useState, useEffect } from "react";
import {
  FolderIcon,
  FileIcon,
  ChevronDown,
  ChevronRight,
  Plus,
  RefreshCw,
  Mic,
  MicOff,
} from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";
import FileNameModal from "./FileNameModal";
import "../styles/Sidebar.css";

const Sidebar = ({ setCode, setCurrentFileName, isFileModalOpen, setIsFileModalOpen }) => {
  const { theme, currentTheme } = useTheme();
  const [files, setFiles] = useState([]);
  const [isExplorerOpen, setIsExplorerOpen] = useState(true);
  const [activeFile, setActiveFile] = useState(null);
  const [commandLogs, setCommandLogs] = useState([]);
  const [isLogOpen, setIsLogOpen] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState(false);
  const [pendingFileName, setPendingFileName] = useState("");
  const [isWaitingForFileName, setIsWaitingForFileName] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState("c");
  const [isWaitingForLanguage, setIsWaitingForLanguage] = useState(false);
  const [isSelectingFile, setIsSelectingFile] = useState(false);
  const [focusedFileIndex, setFocusedFileIndex] = useState(-1);

  // Add voice command hints array
  const voiceCommandHints = [
    { command: "Run code", description: "Compiles and runs your code" },
    { command: "Toggle sidebar", description: "Shows/hides the file explorer" },
    { command: "Light theme", description: "Switches to light theme" },
    { command: "Dark theme", description: "Switches to dark theme" },
    { command: "Save file", description: "Saves current file" },
    { command: "Create file", description: "Opens new file dialog" },
    { command: "Start coding", description: "Enters coding mode" },
    { command: "Stop coding", description: "Exits coding mode" },
  ];

  // Add state for rotating hints
  const [currentHintIndex, setCurrentHintIndex] = useState(0);

  // Add effect for rotating hints
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentHintIndex((prev) => (prev + 2) % voiceCommandHints.length);
    }, 12000); // Change every 12 seconds

    return () => clearInterval(interval);
  }, []);

  const refreshFiles = async () => {
    if (window.electronAPI) {
      const files = await window.electronAPI.getGocoFiles();
      setFiles(files);
    }
  };

  useEffect(() => {
    refreshFiles();
    const lastOpenedFile = localStorage.getItem("lastOpenedFile");
    if (lastOpenedFile) {
      handleFileClick(lastOpenedFile);
    }
  }, []);

  useEffect(() => {
    // Add debug message listener
    const handleDebugMessage = (event) => {
      const { time, type, message } = event.detail;
      if (message.includes("Listening for command")) {
        setIsListening(true);
        setMicError(false);
      } else if (message.includes("Could not understand")) {
        let logEntry = {
          time: time,
          type: "error",
          message: "❌ Couldn't understand audio",
        };
        setCommandLogs((prevLogs) => [logEntry, ...prevLogs].slice(0, 50));
        setMicError(true);
        setIsListening(false);
      } else if (message.includes("Service Unavailable")) {
        let logEntry = {
          time: time,
          type: "error",
          message: "❌ Service unavailable. Trying to reconnect...",
        };
        setCommandLogs((prevLogs) => [logEntry, ...prevLogs].slice(0, 50));
        setMicError(true);
        setIsListening(false);
      } else {
        let logEntry = {
          time: time,
          type: type,
          message: "",
        };
        if (message.startsWith("USER_SAID:")) {
          const userInput = message.split("USER_SAID:")[1].trim();
          if(userInput.includes("NO_MATCH")){
            logEntry = {
              ...logEntry,
              type: "user-input",
              message: `👤 You: "${userInput.split("NO_MATCH")[0].trim()}"`,
            };
            setCommandLogs((prevLogs) => [logEntry, ...prevLogs].slice(0, 50));
          } else if(userInput.includes("Command matched")){
            setIsListening(false);
            setMicError(false);
            logEntry = {
              ...logEntry,
              type: "user-input",
              message: `👤 You: "${userInput.split("Command matched")[0].trim()}"`,
            };
            setCommandLogs((prevLogs) => [logEntry, ...prevLogs].slice(0, 50));
            let logEntry2 = {
              ...logEntry,
              type: "command",
              message: `✅ Executed: "${userInput.split("Command matched:")[0].trim().toUpperCase()}"`,
            };
            setCommandLogs((prevLogs) => [logEntry2, ...prevLogs].slice(0, 50));
          }
        } else if (message.startsWith("SYSTEM_MSG:")) {
          const sysMsg = output.split("SYSTEM_MSG:")[1].trim();
          logEntry = {
            ...logEntry,
            type: "system",
            message: `🔵 System: ${sysMsg}`,
          };
          setCommandLogs((prevLogs) => [logEntry, ...prevLogs].slice(0, 50));
        }
      }
    };

    window.addEventListener("pythonDebug", handleDebugMessage);
    return () => window.removeEventListener("pythonDebug", handleDebugMessage);
  }, []);

  useEffect(() => {
    if (isFileModalOpen) {
      setIsWaitingForFileName(true);
    }
  }, [isFileModalOpen]);

  // Add announceMessage function
  const announceMessage = (message) => {
    const speech = new SpeechSynthesisUtterance(message);
    window.speechSynthesis.speak(speech);
  };

  useEffect(() => {
    const handlePythonOutput = (event) => {
      const { message } = event.detail;
      if (!isFileModalOpen) return;

      if (message.startsWith("USER_SAID:")) {
        const userInput = message.split("USER_SAID:")[1].trim();

        // Handle cancel command
        if (userInput.toLowerCase().includes("cancel") || userInput.toLowerCase().includes("exit")) {
          setIsFileModalOpen(false);
          setPendingFileName("");
          setSelectedLanguage("c");
          setIsWaitingForLanguage(false);
          announceMessage("File creation cancelled");
          return;
        }

        // Handle save name command separately first
        if (userInput.includes("save name") || userInput.includes("Command matched:SAVE_NAME_COMMAND")) {
          if (pendingFileName && !isWaitingForLanguage) {
            handleCreateFile(`${pendingFileName}.${selectedLanguage}`);
            setIsFileModalOpen(false);
            setPendingFileName("");
            setIsWaitingForLanguage(false);
            return;
          }
        }

        // Clean up the input
        const cleanInput = userInput.split("NO_MATCH")[0]
                                  .split("Command matched")[0]
                                  .trim();
        
        if (!cleanInput) return;

        // Handle language selection
        if (isWaitingForLanguage) {
          let lang = cleanInput.toLowerCase();
          if (lang.includes("java")) {
            setSelectedLanguage("java");
            setIsWaitingForLanguage(false);
            announceMessage("Selected Java. Say save name to create file, or cancel to abort");
          } else if (lang.includes("python") || lang.includes("pie")) {
            setSelectedLanguage("py");
            setIsWaitingForLanguage(false);
            announceMessage("Selected Python. Say save name to create file, or cancel to abort");
          } else if (lang.includes("c plus plus") || lang.includes("cpp")) {
            setSelectedLanguage("cpp");
            setIsWaitingForLanguage(false);
            announceMessage("Selected C plus plus. Say save name to create file, or cancel to abort");
          } else if (lang.includes("c")) {
            setSelectedLanguage("c");
            setIsWaitingForLanguage(false);
            announceMessage("Selected C. Say save name to create file, or cancel to abort");
          }
        }
        // Handle filename input
        else if (!pendingFileName) {
          setPendingFileName(cleanInput);
          setIsWaitingForLanguage(true);
          announceMessage("What programming language? Say Java, Python, C plus plus, or C");
        }
      }
    };

    window.addEventListener("pythonDebug", handlePythonOutput);
    return () => window.removeEventListener("pythonDebug", handlePythonOutput);
  }, [isFileModalOpen, pendingFileName, isWaitingForLanguage, selectedLanguage]);

  useEffect(() => {
    const handleFileSelection = () => {
      setIsSelectingFile(true);
      setFocusedFileIndex(-1);
    };

    window.addEventListener("startFileSelection", handleFileSelection);
    return () => window.removeEventListener("startFileSelection", handleFileSelection);
  }, []);

  useEffect(() => {
    if (!isSelectingFile) return;

    const handlePythonOutput = (event) => {
      const { message } = event.detail;
      if (!message.startsWith("USER_SAID:")) return;

      const userInput = message.split("USER_SAID:")[1].trim().toLowerCase();

      // Handle navigation commands
      if (userInput.includes("go up")) {
        setFocusedFileIndex(prev => Math.max(0, prev - 1));
        announceMessage(`Selected ${files[Math.max(0, focusedFileIndex - 1)]}`);
        return;
      }
      if (userInput.includes("go down")) {
        setFocusedFileIndex(prev => Math.min(files.length - 1, prev + 1));
        announceMessage(`Selected ${files[Math.min(files.length - 1, focusedFileIndex + 1)]}`);
        return;
      }

      // Handle confirmation
      if (userInput.includes("yes") || userInput.includes("confirm")) {
        if (focusedFileIndex >= 0) {
          handleFileClick(files[focusedFileIndex]);
          setIsSelectingFile(false);
          setFocusedFileIndex(-1);
          announceMessage(`Opening file ${files[focusedFileIndex]}`);
        }
        return;
      }

      // Handle file name search
      if (focusedFileIndex === -1) {
        const cleanInput = userInput.split("NO_MATCH")[0].trim();
        const matchedFileIndex = files.findIndex(file => 
          file.toLowerCase().includes(cleanInput)
        );

        if (matchedFileIndex !== -1) {
          setFocusedFileIndex(matchedFileIndex);
          announceMessage(`Found file ${files[matchedFileIndex]}. Say confirm to open, or navigate using go up or go down`);
        } else {
          setFocusedFileIndex(0);
          announceMessage("File not found. Navigate through files using go up or go down");
        }
      }
    };

    window.addEventListener("pythonDebug", handlePythonOutput);
    return () => window.removeEventListener("pythonDebug", handlePythonOutput);
  }, [isSelectingFile, focusedFileIndex, files]);

  const handleFileClick = async (fileName) => {
    try {
      const content = await window.electronAPI.readFile(fileName);
      setCode(content);
      setCurrentFileName(fileName);
      setActiveFile(fileName);
      localStorage.setItem("lastOpenedFile", fileName);
    } catch (error) {
      console.error("Failed to read file:", error);
    }
  };

  const handleCreateFile = async (fileName) => {
    try {
      await window.electronAPI.createFile(fileName);
      await refreshFiles();
      setCode("");
      setCurrentFileName(fileName);
      setActiveFile(fileName);
      announceMessage(`Created new ${selectedLanguage} file named ${fileName}`);
    } catch (error) {
      console.error("Failed to create file:", error);
      announceMessage("Failed to create file");
    }
  };

  return (
    <div
      className="sidebar"
      style={{
        backgroundColor: theme?.sidebar?.bg,
        borderRight: `1px solid ${theme?.sidebar?.divider}`,
      }}
    >
      <div className="sidebar-explorer">
        <div className="section-header" style={{ color: theme?.sidebar?.text }}>
          <span className="section-title">EXPLORER</span>
        </div>

        <div className="folder-section">
          <div
            className="folder-header"
            style={{ color: theme?.sidebar?.text }}
          >
            {isExplorerOpen ? (
              <ChevronDown
                size={16}
                style={{ color: theme?.sidebar?.icon }}
                onClick={() => setIsExplorerOpen(false)}
              />
            ) : (
              <ChevronRight
                size={16}
                style={{ color: theme?.sidebar?.icon }}
                onClick={() => setIsExplorerOpen(true)}
              />
            )}
            <FolderIcon size={16} style={{ color: theme?.sidebar?.icon }} />
            <span>PROJECT FILES</span>
            <div className="folder-actions">
              <button
                className="action-button"
                onClick={() => setIsFileNameModalOpen(true)}
                title="New File"
                style={{ color: theme?.sidebar?.icon }}
              >
                <Plus size={16} />
              </button>
              <button
                className="action-button"
                onClick={refreshFiles}
                title="Refresh"
                style={{ color: theme?.sidebar?.icon }}
              >
                <RefreshCw size={16} />
              </button>
            </div>
          </div>

          {isExplorerOpen && (
            <div className="file-list">
              {files.map((file, index) => (
                <div
                  key={file}
                  className={`file-item ${activeFile === file ? "active" : ""} ${
                    isSelectingFile && index === focusedFileIndex ? "focused" : ""
                  }`}
                  onClick={() => handleFileClick(file)}
                  style={{
                    backgroundColor:
                      activeFile === file
                        ? theme?.sidebar?.activeItem
                        : isSelectingFile && index === focusedFileIndex
                        ? theme?.sidebar?.focusedItem || "#4a5568"
                        : "transparent",
                    color: theme?.sidebar?.text,
                    transition: "background-color 0.2s",
                  }}
                >
                  <FileIcon size={16} style={{ color: theme?.sidebar?.icon }} />
                  <span className="file-name">{file}</span>
                </div>
              ))}
              {files.length === 0 && (
                <div
                  className="empty-message"
                  style={{ color: theme?.text || "#666666" }}
                >
                  No files yet
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="command-log-section">
        <div className="section-header" style={{ color: theme?.sidebar?.text }}>
          <div
            className="folder-header"
            style={{
              color: theme?.sidebar?.text,
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            {isLogOpen ? (
              <ChevronDown
                size={16}
                style={{ color: theme?.sidebar?.icon }}
                onClick={() => setIsLogOpen(false)}
              />
            ) : (
              <ChevronRight
                size={16}
                style={{ color: theme?.sidebar?.icon }}
                onClick={() => setIsLogOpen(true)}
              />
            )}
            <span>VOICE COMMAND LOG</span>
            {isListening ? (
              <Mic
                size={16}
                style={{
                  color: theme?.sidebar?.icon,
                  animation: "pulse 1.5s infinite",
                }}
              />
            ) : micError ? (
              <MicOff
                size={16}
                style={{
                  color: "#ff4444",
                  animation: "shake 0.5s",
                }}
              />
            ) : (
              <MicOff size={16} style={{ color: theme?.sidebar?.icon }} />
            )}
          </div>
        </div>

        {isLogOpen && (
          <div
            className="command-logs"
            style={{
              color: theme?.sidebar?.text,
              backgroundColor: theme?.sidebar?.bg,
              maxHeight: "75%",
              overflowY: "auto",
              padding: "8px",
              fontSize: "12px",
            }}
          >
            {commandLogs.map((log, index) => (
              <div
                key={index}
                className="log-entry"
                style={{
                  backgroundColor:
                    log.type === "user-input"
                      ? theme?.sidebar?.logEntry?.userInput
                      : log.type === "command"
                      ? theme?.sidebar?.logEntry?.success
                      : log.type === "error"
                      ? theme?.sidebar?.logEntry?.error
                      : theme?.sidebar?.logEntry?.bg,
                }}
              >
                <div style={{ color: theme?.sidebar?.logEntry?.timeText }}>
                  {log.time}
                </div>
                <div
                  style={{
                    color:
                      log.type === "error"
                        ? theme?.sidebar?.logEntry?.errorText
                        : log.type === "user-input"
                        ? theme?.sidebar?.logEntry?.userText
                        : log.type === "command"
                        ? theme?.sidebar?.logEntry?.successText
                        : theme?.sidebar?.text,
                  }}
                >
                  {log.message}
                </div>
              </div>
            ))}
            {commandLogs.length === 0 && (
              <div
                className="empty-message"
                style={{
                  color: theme?.sidebar?.voiceCommands?.headerText || "#666666",
                  textAlign: "center",
                  padding: "16px",
                }}
              >
                No commands yet. Try saying something!
              </div>
            )}
          </div>
        )}
      </div>

      <div
        className="voice-commands-footer"
        style={{
          backgroundColor: theme?.sidebar?.voiceCommands?.background,
          borderTop: `1px solid ${theme?.sidebar?.voiceCommands?.border}`,
          padding: "12px",
        }}
      >
        <div
          style={{
            color: theme?.sidebar?.voiceCommands?.headerText,
            fontSize: "12px",
            marginBottom: "8px",
            fontWeight: "600",
          }}
        >
          Voice Commands
        </div>
        {voiceCommandHints
          .slice(currentHintIndex, currentHintIndex + 2)
          .map((hint, idx) => (
            <div
              key={idx}
              className="command-hint"
              style={{
                marginBottom: "8px",
                padding: "6px",
                borderRadius: "4px",
                backgroundColor: theme?.sidebar?.bg,
              }}
            >
              <div
                className="command-hint-text"
                style={{
                  color: theme?.sidebar?.voiceCommands?.commandText,
                  fontWeight: "500",
                  marginBottom: "2px",
                }}
              >
                "{hint.command}"
              </div>
              <div
                className="command-hint-description"
                style={{
                  color: theme?.sidebar?.voiceCommands?.descriptionText,
                  fontSize: "12px",
                }}
              >
                {hint.description}
              </div>
            </div>
          ))}
      </div>

      {isFileModalOpen && (
        <FileNameModal
          onClose={() => {
            setIsFileModalOpen(false);
            setPendingFileName("");
            setSelectedLanguage("c");
            setIsWaitingForLanguage(false);
          }}
          onCreateFile={handleCreateFile}
          existingFiles={files}
          pendingFileName={pendingFileName}
          selectedLanguage={selectedLanguage}
          isWaitingForLanguage={isWaitingForLanguage}
        />
      )}
    </div>
  );
};

// Add these animations to your CSS file
const styleSheet = document.createElement("style");
styleSheet.textContent = `
  @keyframes pulse {
    0% { opacity: 1; }
    50% { opacity: 0.5; }
    100% { opacity: 1; }
  }

  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    25% { transform: translateX(2px); }
    75% { transform: translateX(-2px); }
  }
`;
document.head.appendChild(styleSheet);

export default Sidebar;
