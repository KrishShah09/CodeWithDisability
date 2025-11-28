import React, { useState, useEffect } from "react";
import {
  FolderIcon,
  FileIcon,
  ChevronDown,
  ChevronRight,
  Plus,
  RefreshCw,
} from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";
import FileNameModal from "./FileNameModal";
import "../styles/Sidebar.css";

const Sidebar = ({ setCode, setCurrentFileName }) => {
  const { theme } = useTheme();
  const [files, setFiles] = useState([]);
  const [isFileNameModalOpen, setIsFileNameModalOpen] = useState(false);
  const [isExplorerOpen, setIsExplorerOpen] = useState(true);
  const [activeFile, setActiveFile] = useState(null);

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
      setIsFileNameModalOpen(false);
    } catch (error) {
      console.error("Failed to create file:", error);
    }
  };

  return (
    <div
      className="sidebar"
      style={{ backgroundColor: theme?.sidebar || "#f0f0f0" }}
    >
      <div className="sidebar-explorer">
        <div
          className="section-header"
          style={{ color: theme?.text || "#000000" }}
        >
          <span className="section-title">EXPLORER</span>
        </div>

        <div className="folder-section">
          <div
            className="folder-header"
            style={{ color: theme?.text || "#000000" }}
          >
            {isExplorerOpen ? (
              <ChevronDown size={16} onClick={() => setIsExplorerOpen(false)} />
            ) : (
              <ChevronRight size={16} onClick={() => setIsExplorerOpen(true)} />
            )}
            <FolderIcon size={16} />
            <span>PROJECT FILES</span>
            <div className="folder-actions">
              <button
                className="action-button"
                onClick={() => setIsFileNameModalOpen(true)}
                title="New File"
                style={{ color: theme?.text || "#000000" }}
              >
                <Plus size={16} />
              </button>
              <button
                className="action-button"
                onClick={refreshFiles}
                title="Refresh"
                style={{ color: theme?.text || "#000000" }}
              >
                <RefreshCw size={16} />
              </button>
            </div>
          </div>

          {isExplorerOpen && (
            <div className="file-list">
              {files.map((file) => (
                <div
                  key={file}
                  className={`file-item ${activeFile === file ? "active" : ""}`}
                  onClick={() => handleFileClick(file)}
                  style={{
                    backgroundColor:
                      activeFile === file
                        ? theme?.activeItem || "#e0e0e0"
                        : "transparent",
                    color: theme?.text || "#000000",
                  }}
                >
                  <FileIcon size={16} />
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

      {isFileNameModalOpen && (
        <FileNameModal
          onClose={() => setIsFileNameModalOpen(false)}
          onCreateFile={handleCreateFile}
          existingFiles={files}
        />
      )}
    </div>
  );
};

export default Sidebar;
