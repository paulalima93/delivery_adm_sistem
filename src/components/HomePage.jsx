import { useNavigate } from 'react-router-dom'
import './HomePage.css'

function HomePage() {
  const navigate = useNavigate()

  return (
    <div className="home-page">
      <div className="home-content">
        <h1 className="home-title">🍽️ Sistema de Delivery</h1>
        <p className="home-subtitle">Gerencie pedidos e reservas do seu restaurante</p>
        
        <div className="home-buttons">
          <button 
            className="home-button pedidos-button"
            onClick={() => navigate('/pedidos')}
          >
            <div className="button-icon">📦</div>
            <div className="button-content">
              <h2>Pedidos</h2>
              <p>Visualize e gerencie os pedidos de delivery</p>
            </div>
            <div className="button-arrow">→</div>
          </button>

          <button 
            className="home-button reservas-button"
            onClick={() => navigate('/reservas')}
          >
            <div className="button-icon">📅</div>
            <div className="button-content">
              <h2>Reservas</h2>
              <p>Visualize e gerencie as reservas de mesas</p>
            </div>
            <div className="button-arrow">→</div>
          </button>
        </div>
      </div>
    </div>
  )
}

export default HomePage
