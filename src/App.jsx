import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from 'react-router-dom'
import { Component } from 'react'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Login from './components/Login'
import HomePage from './components/HomePage'
import ListaPedidos from './components/ListaPedidos'
import DetalhesPedido from './components/DetalhesPedido'
import ListaReservas from './components/ListaReservas'
import DetalhesReserva from './components/DetalhesReserva'
import './App.css'

class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('Erro capturado pelo ErrorBoundary:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#333' }}>
          <h1>Ops! Algo deu errado</h1>
          <p>Erro: {this.state.error?.message || 'Erro desconhecido'}</p>
          <button 
            onClick={() => window.location.href = '/'}
            style={{ 
              marginTop: '1rem', 
              padding: '0.7rem 1.5rem', 
              background: '#667eea', 
              color: 'white', 
              border: 'none', 
              borderRadius: '8px',
              cursor: 'pointer'
            }}
          >
            Voltar para Home
          </button>
        </div>
      )
    }

    return this.props.children
  }
}

// Componente de botão de logout
function LogoutButton() {
  const { logout } = useAuth()

  return (
    <button
      onClick={logout}
      className="btn-logout"
      style={{
        background: 'rgba(255, 255, 255, 0.2)',
        color: '#333',
        border: '1px solid rgba(0, 0, 0, 0.1)',
        padding: '0.5rem 1rem',
        borderRadius: '8px',
        cursor: 'pointer',
        fontWeight: '600',
        fontSize: '0.9rem',
        transition: 'all 0.3s ease'
      }}
      onMouseEnter={(e) => {
        e.target.style.background = 'rgba(255, 255, 255, 0.3)'
      }}
      onMouseLeave={(e) => {
        e.target.style.background = 'rgba(255, 255, 255, 0.2)'
      }}
    >
      Sair
    </button>
  )
}

// Componente para proteger rotas privadas
function PrivateRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="loading-container" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="spinner" style={{ border: '4px solid rgba(102, 126, 234, 0.1)', borderTop: '4px solid #667eea', borderRadius: '50%', width: '50px', height: '50px', animation: 'spin 1s linear infinite' }}></div>
        <p style={{ marginLeft: '1rem' }}>Carregando...</p>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return children
}

function AppContent() {
  const location = useLocation()
  const showHeader = location.pathname !== '/' && location.pathname !== '/login'
  const { user } = useAuth()

  return (
    <ErrorBoundary>
      <div className="app">
        {showHeader && user && (
          <header className="app-header">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <h1>🍽️ Sistema de Delivery - Restaurante</h1>
              <LogoutButton />
            </div>
          </header>
        )}
        <main className={showHeader ? "app-main" : "app-main-full"}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/"
              element={
                <PrivateRoute>
                  <HomePage />
                </PrivateRoute>
              }
            />
            <Route
              path="/pedidos"
              element={
                <PrivateRoute>
                  <ListaPedidos />
                </PrivateRoute>
              }
            />
            <Route
              path="/pedido/:id"
              element={
                <PrivateRoute>
                  <DetalhesPedido />
                </PrivateRoute>
              }
            />
            <Route
              path="/reservas"
              element={
                <PrivateRoute>
                  <ListaReservas />
                </PrivateRoute>
              }
            />
            <Route
              path="/reserva/:id"
              element={
                <PrivateRoute>
                  <DetalhesReserva />
                </PrivateRoute>
              }
            />
          </Routes>
        </main>
      </div>
    </ErrorBoundary>
  )
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  )
}

export default App
