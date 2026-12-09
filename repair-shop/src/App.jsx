import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import NavBar from './components/NavBar.jsx';
import LoginPage from './pages/LoginPage.jsx';
import HomePage from './pages/HomePage.jsx';
import { useAuth } from './context/AuthContext.jsx';

const App = () => {
  const { user } = useAuth();

  return (
    <div className="container">
      <NavBar />
      {/* Sidebar placeholder – will contain navigation links */}
      <aside className="sidebar">
        <button className="hamburger" aria-label="Menu">☰</button>
        <nav>
          <a href="/" className="active">Dashboard</a>
          {/* Future links go here */}
        </nav>
      </aside>
      <main className="main-content">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={user ? <HomePage /> : <Navigate to="/login" replace />}
          />
        </Routes>
      </main>
    </div>
  );
};

export default App;
