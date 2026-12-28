// import { useState } from 'react'
// import Header from "./components/Header.jsx";
import MainPage from "./components/MainPage.jsx";
import { Login } from "./components/Login.jsx";
import { Navigate, Routes, Route } from "react-router";
import "./App.css";
import { Register } from "./components/Register.jsx";

function RequireAuth({ children }) {
  if (!localStorage.getItem("token")) {
    return <Navigate to="/register" replace />;
  }
  return children;
}

function App() {
  return (
    <>
      <Routes>
        <Route
          path="/"
          element={
            <RequireAuth>
              <MainPage />
            </RequireAuth>
          }
        />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
