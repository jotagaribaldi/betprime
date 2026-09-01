import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import './Layout.css';

interface LayoutProps {
  children: React.ReactNode;
}

const navItems = [
  { path: '/', label: 'Dashboard', icon: '📊' },
  { path: '/upcoming', label: 'Jogos do Dia', icon: '🗓️' },
  { path: '/analysis/new', label: 'Nova Análise', icon: '⚽' },
  { path: '/analyses', label: 'Análises Salvas', icon: '💾' },
  { path: '/backtesting', label: 'Auditoria', icon: '🔬' },
  { path: '/sync', label: 'Sincronização', icon: '🔗' },
];

export default function Layout({ children }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  return (
    <div className="layout">
      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? '' : 'collapsed'}`}>
        <div className="sidebar-header">
          <div className="logo">
            <span className="logo-icon">⚡</span>
            {sidebarOpen && <span className="logo-text">BetPrime</span>}
          </div>
          <button
            className="sidebar-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? '◀' : '▶'}
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `nav-item ${isActive ? 'active' : ''}`
              }
              end={item.path === '/'}
            >
              <span className="nav-icon">{item.icon}</span>
              {sidebarOpen && <span className="nav-label">{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          {sidebarOpen && (
            <div className="sidebar-disclaimer">
              <p>⚠️ Todas as probabilidades são estimativas. Não existe garantia de resultado.</p>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <header className="top-header">
          <div className="breadcrumb">
            {location.pathname === '/' && 'Dashboard'}
            {location.pathname === '/upcoming' && '🗓️ Jogos do Dia'}
            {location.pathname === '/analysis/new' && 'Nova Análise'}
            {location.pathname === '/analyses' && 'Análises Salvas'}
            {location.pathname === '/backtesting' && 'Auditoria & Backtesting'}
            {location.pathname === '/sync' && '🔗 Sincronização de Dados'}
            {location.pathname.includes('/results') && 'Resultados da Análise'}
          </div>
          <div className="header-actions">
            <span className="badge badge-blue">Modo Básico</span>
            {user && (
              <div className="user-profile-header">
                <span className="user-name">👤 {user.name}</span>
                <button className="btn-logout" onClick={handleLogout} title="Sair">
                  🚪 Sair
                </button>
              </div>
            )}
          </div>
        </header>
        <div className="page-content animate-fade-in">
          {children}
        </div>
      </main>
    </div>
  );
}
