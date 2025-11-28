import React, { useState, useEffect, useRef } from "react";
import "./Textarea.css";

const Textarea = () => {
  const [code, setCode] = useState("");
  const [lines, setLines] = useState(1); // For tracking line numbers
  const [history, setHistory] = useState([]); // Stack to store code history
  const [historyIndex, setHistoryIndex] = useState(-1); // Tracks current position in history
  const textareaRef = useRef(null);

  useEffect(() => {
    // Update line numbers whenever the code changes
    setLines(code.split("\n").length);
  }, [code]);

  const handleInputChange = (e) => {
    const newCode = e.target.value;
    setCode(newCode);

    // Push the new code to the history and adjust the history index
    setHistory((prevHistory) => {
      const newHistory = [...prevHistory.slice(0, historyIndex + 1), newCode];
      return newHistory;
    });
    setHistoryIndex((prevIndex) => prevIndex + 1);
  };

  const handleKeyDown = (e) => {
    const { key, target } = e;
    const start = target.selectionStart;
    const end = target.selectionEnd;

    // Handle undo (Ctrl + Z)
    if (e.ctrlKey && key === "z") {
      e.preventDefault();
      handleUndo();
    }
    // Handle auto-closing brackets
    else if (key === "(") {
      e.preventDefault();
      insertText("(", ")", start, end);
    } else if (key === "{") {
      e.preventDefault();
      insertText("{", "}", start, end);
    } else if (key === "[") {
      e.preventDefault();
      insertText("[", "]", start, end);
    }
    // Handle indentation (add 4 spaces when Enter is pressed)
    else if (key === "Enter") {
      e.preventDefault();
      const indentation = getCurrentIndentation(target);
      insertText("\n" + indentation, "", start, end);
    }
  };

  // Helper function to insert text at the cursor
  const insertText = (left, right, start, end) => {
    const newCode =
      code.substring(0, start) + left + right + code.substring(end);
    setCode(newCode);
    updateHistory(newCode);
    setTimeout(() => {
      textareaRef.current.selectionStart = textareaRef.current.selectionEnd =
        start + 1;
    }, 0);
  };

  // Get the current indentation level
  const getCurrentIndentation = (target) => {
    const lines = target.value.substring(0, target.selectionStart).split("\n");
    const currentLine = lines[lines.length - 1];
    return currentLine.match(/^\s*/)[0]; // Return the whitespace (indentation) of the current line
  };

  // Undo function
  const handleUndo = () => {
    if (historyIndex > 0) {
      const newHistoryIndex = historyIndex - 1;
      const previousCode = history[newHistoryIndex];
      setCode(previousCode);
      setHistoryIndex(newHistoryIndex);
    }
  };

  // Update history function
  const updateHistory = (newCode) => {
    setHistory((prevHistory) => {
      const newHistory = [...prevHistory.slice(0, historyIndex + 1), newCode];
      return newHistory;
    });
    setHistoryIndex((prevIndex) => prevIndex + 1);
  };

  return (
    <div className="editor-container">
      <div className="line-numbers">
        {Array.from({ length: lines }, (_, i) => (
          <div key={i} className="line-number">
            {i + 1}
          </div>
        ))}
      </div>
      <textarea
        ref={textareaRef}
        className="code-textarea"
        value={code}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        spellCheck="false"
      />
    </div>
  );
};

export default Textarea;
