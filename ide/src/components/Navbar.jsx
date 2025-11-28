import React, { useEffect, useState } from "react";
import SpeechRecognition, {
  useSpeechRecognition,
} from "react-speech-recognition";
import { LayoutIcon, Mic, MicOff } from "lucide-react";
import ThemeSelector from "./ThemeSelector";
import { useTheme } from "../contexts/ThemeContext";
import "../styles/Navbar.css";

const Navbar = ({ isVerticalLayout, setIsVerticalLayout, onVoiceInput }) => {
  const { theme, setCurrentTheme, currentTheme } = useTheme();
  const [autoListening, setAutoListening] = useState(true);
  const [commandMappings, setCommandMappings] = useState([]);

  // Function to announce theme changes via speech synthesis
  const announceThemeChange = (themeName) => {
    const speech = new SpeechSynthesisUtterance(`${themeName} theme activated`);
    window.speechSynthesis.speak(speech);
  };

  // Function for general voice announcements
  const announceMessage = (message) => {
    const speech = new SpeechSynthesisUtterance(message);
    window.speechSynthesis.speak(speech);
  };

  const commands = [
    {
      command: ["run code", "execute"],
      callback: () => {
        console.log("Voice command received: run code");
        window.dispatchEvent(new CustomEvent("runCode"));
        announceMessage("Running code");
      },
    },
    {
      command: [
        "open sidebar",
        "close sidebar",
        "hide sidebar",
        "show sidebar",
      ],
      callback: () => {
        console.log("Voice command received: toggle sidebar");
        window.dispatchEvent(new CustomEvent("toggleSidebar"));
        announceMessage("Toggling sidebar");
      },
    },
    {
      command: ["light theme", "light mode"],
      callback: () => {
        console.log("Voice command received: light theme/mode");
        setCurrentTheme("light");
        localStorage.setItem("theme", "light");
        announceThemeChange("Light");
      },
    },
    {
      command: ["dark theme", "dark mode"],
      callback: () => {
        console.log("Voice command received: dark theme/mode");
        setCurrentTheme("dark");
        localStorage.setItem("theme", "dark");
        announceThemeChange("Dark");
      },
    },
    {
      command: ["create file", "new file"],
      callback: () => {
        window.dispatchEvent(new CustomEvent("createFile"));
        announceMessage("Creating new file");
      },
    },
    {
      command: "stop listening",
      callback: () => {
        SpeechRecognition.stopListening();
        setAutoListening(false);
        announceMessage("Voice commands deactivated");
      },
    },
    {
      command: "start listening",
      callback: () => {
        SpeechRecognition.startListening({ continuous: true });
        setAutoListening(true);
        announceMessage("Voice commands activated");
      },
    },
    {
      command: "body",
      callback: () => onVoiceInput("#include<stdio.h>\n\nvoid main() {\n"),
    },
    {
      command: "end",
      callback: () => onVoiceInput("}\n"),
    },
    {
      command: "bracket open",
      callback: () => onVoiceInput("("),
    },
    {
      command: "bracket close",
      callback: () => onVoiceInput(")"),
    },
    {
      command: "curly open",
      callback: () => onVoiceInput("{"),
    },
    {
      command: "curly close",
      callback: () => onVoiceInput("}"),
    },
    {
      command: "semicolon",
      callback: () => onVoiceInput(";"),
    },
    {
      command: "new line",
      callback: () => onVoiceInput("\n"),
    },
  ];

  const {
    transcript,
    listening,
    resetTranscript,
    browserSupportsSpeechRecognition,
  } = useSpeechRecognition({ commands });

  // Start listening on component mount
  useEffect(() => {
    if (browserSupportsSpeechRecognition && autoListening) {
      const startListening = async () => {
        try {
          await SpeechRecognition.startListening({ continuous: true });
          announceMessage("Voice commands activated");
        } catch (error) {
          console.error("Failed to start voice recognition:", error);
        }
      };
      startListening();
    }

    return () => {
      if (browserSupportsSpeechRecognition) {
        SpeechRecognition.stopListening();
      }
    };
  }, []);

  // Monitor speech recognition status
  useEffect(() => {
    console.log("Speech recognition status:", {
      listening,
      transcript,
      autoListening,
    });
  }, [listening, transcript, autoListening]);

  // Process unmatched speech input
  useEffect(() => {
    if (transcript) {
      console.log("Raw transcript received:", transcript);
      if (!listening) {
        console.log("Processing unmatched speech input");
        let processedTranscript = transcript
          .toLowerCase()
          .replace(/bracket open/g, "(")
          .replace(/bracket close/g, ")")
          .replace(/curly open/g, "{")
          .replace(/curly close/g, "}")
          .replace(/new line/g, "\n")
          .replace(/semicolon/g, ";");

        console.log("Processed transcript:", processedTranscript);
        onVoiceInput(processedTranscript);
        resetTranscript();
      }
    }
  }, [transcript, listening]);

  const handleVoiceCommand = () => {
    if (listening) {
      console.log("Stopping voice recognition");
      SpeechRecognition.stopListening();
      setAutoListening(false);
      announceMessage("Voice commands deactivated");
    } else {
      console.log("Starting voice recognition");
      announceMessage("Voice commands activated");
      resetTranscript();
      SpeechRecognition.startListening({ continuous: true });
      setAutoListening(true);
    }
  };

  if (!browserSupportsSpeechRecognition) {
    return (
      <nav
        className="navbar"
        style={{
          backgroundColor: theme?.nav || "#ffffff", // Fallback to white if theme.nav is undefined
          borderBottom: `2px solid ${theme?.border || "#cccccc"}`, // Fallback to light gray if theme.border is undefined
        }}
      >
        <div className="navbar-left">
          <span
            className="app-title"
            style={{ color: theme?.editor?.text || "#000000" }}
          >
            🎮 GoCode Studio
          </span>
        </div>
        <div className="navbar-right">
          <ThemeSelector />
          <button
            className="nav-button"
            style={{
              backgroundColor: theme?.buttons?.primary?.bg || "#ccccff", // Fallback to light blue if undefined
              color: theme?.buttons?.primary?.text || "#000000", // Fallback to black if undefined
            }}
            onClick={() => setIsVerticalLayout(!isVerticalLayout)}
            onMouseOver={
              (e) =>
                (e.currentTarget.style.backgroundColor =
                  theme?.buttons?.primary?.hoverBg || "#9999ff") // Fallback to darker blue if undefined
            }
            onMouseOut={(e) =>
              (e.currentTarget.style.backgroundColor =
                theme?.buttons?.primary?.bg || "#ccccff")
            }
          >
            <LayoutIcon className="icon" />
          </button>
        </div>
      </nav>
    );
  }

  return (
    <nav
      className="navbar"
      style={{
        backgroundColor: theme?.nav || "#ffffff", // Fallback to white if theme.nav is undefined
        borderBottom: `2px solid ${theme?.border || "#cccccc"}`, // Fallback to light gray if theme.border is undefined
      }}
    >
      <div className="navbar-left">
        <span
          className="app-title"
          style={{ color: theme?.editor?.text || "#000000" }}
        >
          🎮 GoCode Studio
        </span>
        <div className="voice-status">
          {listening && (
            <span style={{ color: theme?.editor?.text || "#000000" }}>
              Listening...
            </span>
          )}
        </div>
      </div>
      <div className="navbar-right">
        <ThemeSelector />
        <button
          className={`nav-button ${listening ? "listening" : ""}`}
          title={listening ? "Stop Listening" : "Voice Command"}
          style={{
            backgroundColor: listening
              ? theme?.buttons?.accent?.hoverBg || "#ffcccc" // Fallback to light red if undefined
              : theme?.buttons?.accent?.bg || "#ff9999", // Fallback to red if undefined
            color: theme?.buttons?.accent?.text || "#ffffff", // Fallback to white if undefined
          }}
          onClick={handleVoiceCommand}
          onMouseOver={(e) =>
            !listening &&
            (e.currentTarget.style.backgroundColor =
              theme?.buttons?.accent?.hoverBg || "#ffcccc")
          }
          onMouseOut={(e) =>
            !listening &&
            (e.currentTarget.style.backgroundColor =
              theme?.buttons?.accent?.bg || "#ff9999")
          }
        >
          {listening ? <MicOff className="icon" /> : <Mic className="icon" />}
        </button>
        <button
          className="nav-button"
          style={{
            backgroundColor: theme?.buttons?.primary?.bg || "#ccccff", // Fallback to light blue if undefined
            color: theme?.buttons?.primary?.text || "#000000", // Fallback to black if undefined
          }}
          onClick={() => setIsVerticalLayout(!isVerticalLayout)}
          onMouseOver={
            (e) =>
              (e.currentTarget.style.backgroundColor =
                theme?.buttons?.primary?.hoverBg || "#9999ff") // Fallback to darker blue if undefined
          }
          onMouseOut={(e) =>
            (e.currentTarget.style.backgroundColor =
              theme?.buttons?.primary?.bg || "#ccccff")
          }
        >
          <LayoutIcon className="icon" />
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
