import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HashRouter } from "react-router-dom";
import "./App.css";
import IDE from "./IDE";
import React from "react";
function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<IDE />} />
      </Routes>
    </HashRouter>
  );
}

export default App;
