import { useState } from 'react';
import { Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import { auth } from './api.js';
import Landing from './pages/Landing.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import NewBrief from './pages/NewBrief.jsx';
import SharedBrief from './pages/SharedBrief.jsx';
import BriefView from './pages/BriefView.jsx';

function Navbar({ user, onLogout }) {
  return (
    <header className="nav">
      <div className="nav-inner">
        <Link to="/" className="logo">
          <span className="logo-mark">B</span> BriefReady
        </Link>
        <nav>
          {user ? (
            <>
              <Link to="/briefs/new" className="btn btn-primary btn-sm">+ New brief</Link>
              <span className="nav-user">Hi, {user.name.split(' ')[0]}</span>
              <button className="btn btn-ghost btn-sm" onClick={onLogout}>Log out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">Log in</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Get started</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export default function App() {
  const [user, setUser] = useState(auth.user());
  const navigate = useNavigate();

  const onAuth = (token, u) => {
    auth.save(token, u);
    setUser(u);
    navigate('/');
  };
  const onLogout = () => {
    auth.clear();
    setUser(null);
    navigate('/');
  };
  const priv = (el) => (user ? el : <Navigate to="/login" replace />);

  return (
    <>
      <Navbar user={user} onLogout={onLogout} />
      <main className="container">
        <Routes>
          <Route path="/" element={user ? <Dashboard /> : <Landing />} />
          <Route path="/login" element={user ? <Navigate to="/" /> : <AuthPage mode="login" onAuth={onAuth} />} />
          <Route path="/register" element={user ? <Navigate to="/" /> : <AuthPage mode="register" onAuth={onAuth} />} />
          <Route path="/briefs/new" element={priv(<NewBrief />)} />
          <Route path="/briefs/:id" element={priv(<BriefView />)} />
          <Route path="/s/:token" element={<SharedBrief />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
      <footer className="footer">BriefReady · Anushka Jain and Yug Thakral</footer>
    </>
  );
}
