import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../firebase/config'
import './DetalhesReserva.css'

function DetalhesReserva() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [reserva, setReserva] = useState(null)
  const [cliente, setCliente] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const buscarReserva = async () => {
      try {
        const reservaRef = doc(db, 'reservas', id)
        const reservaSnap = await getDoc(reservaRef)

        if (reservaSnap.exists()) {
          const reservaData = {
            id: reservaSnap.id,
            ...reservaSnap.data()
          }
          
          setReserva(reservaData)

          // Buscar dados do cliente na coleção usuarios usando o uid
          if (reservaData.uid) {
            try {
              const clienteRef = doc(db, 'usuarios', reservaData.uid)
              const clienteSnap = await getDoc(clienteRef)
              
              if (clienteSnap.exists()) {
                setCliente(clienteSnap.data())
              }
            } catch (err) {
              console.error('Erro ao buscar dados do cliente:', err)
            }
          }
        } else {
          setError('Reserva não encontrada')
        }
        setLoading(false)
      } catch (err) {
        console.error('Erro ao buscar reserva:', err)
        setError('Erro ao carregar detalhes da reserva')
        setLoading(false)
      }
    }

    if (id) {
      buscarReserva()
    }
  }, [id])

  const formatarData = (timestamp) => {
    if (!timestamp) return 'Data não disponível'
    
    // Se for um Timestamp do Firestore (tem método toDate)
    if (timestamp && typeof timestamp.toDate === 'function') {
      try {
        const date = timestamp.toDate()
        return date.toLocaleString('pt-BR')
      } catch (err) {
        console.warn('Erro ao converter timestamp:', err)
        return 'Data inválida'
      }
    }
    
    // Se for um objeto com seconds e nanoseconds (Timestamp serializado)
    if (timestamp && typeof timestamp === 'object' && timestamp.seconds) {
      try {
        const date = new Date(timestamp.seconds * 1000)
        return date.toLocaleString('pt-BR')
      } catch (err) {
        console.warn('Erro ao converter timestamp serializado:', err)
        return 'Data inválida'
      }
    }
    
    // Se for uma string ou número
    try {
      const date = new Date(timestamp)
      if (isNaN(date.getTime())) {
        return String(timestamp) // Se não for uma data válida, retorna como string
      }
      return date.toLocaleString('pt-BR')
    } catch (err) {
      return String(timestamp) // Fallback: converte para string
    }
  }

  const formatarDataReserva = (dataString) => {
    if (!dataString) return 'Data não informada'
    
    // Se for um Timestamp, converter
    if (dataString && typeof dataString.toDate === 'function') {
      try {
        const date = dataString.toDate()
        return date.toLocaleDateString('pt-BR')
      } catch (err) {
        console.warn('Erro ao converter data da reserva:', err)
      }
    }
    
    // Se for um objeto com seconds
    if (dataString && typeof dataString === 'object' && dataString.seconds) {
      try {
        const date = new Date(dataString.seconds * 1000)
        return date.toLocaleDateString('pt-BR')
      } catch (err) {
        console.warn('Erro ao converter data serializada:', err)
      }
    }
    
    // Se for string, retorna como está
    return String(dataString)
  }

  const formatarHora = (horaString) => {
    if (!horaString) return 'Hora não informada'
    
    // Garantir que é uma string
    const hora = typeof horaString === 'string' ? horaString : String(horaString)
    
    // Se tiver formato de hora (contém :), retorna apenas HH:MM
    if (hora.includes(':')) {
      return hora.substring(0, 5)
    }
    
    // Se não tiver formato de hora, retorna como está
    return hora
  }

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Carregando detalhes da reserva...</p>
      </div>
    )
  }

  if (error || !reserva) {
    return (
      <div className="error-container">
        <p className="error-message">{error || 'Reserva não encontrada'}</p>
        <button className="btn-voltar" onClick={() => navigate('/reservas')}>
          ← Voltar para lista
        </button>
      </div>
    )
  }

  return (
    <div className="detalhes-reserva">
      <div className="detalhes-header">
        <button className="btn-voltar" onClick={() => navigate('/reservas')}>
          ← Voltar
        </button>
        <h2>Detalhes da Reserva</h2>
        <span className="reserva-badge-large">
          {reserva.assentos} {reserva.assentos === 1 ? 'pessoa' : 'pessoas'}
        </span>
      </div>

      <div className="detalhes-content">
        <div className="detalhes-section">
          <h3>Informações da Reserva</h3>
          <div className="info-grid">
            <div className="info-card">
              <span className="info-label">ID da Reserva</span>
              <span className="info-value">{reserva.id}</span>
            </div>
            <div className="info-card">
              <span className="info-label">Data da Reserva</span>
              <span className="info-value">{formatarDataReserva(reserva.data)}</span>
            </div>
            <div className="info-card">
              <span className="info-label">Horário</span>
              <span className="info-value">{formatarHora(reserva.hora)}</span>
            </div>
            <div className="info-card">
              <span className="info-label">Número de Assentos</span>
              <span className="info-value">{String(reserva.assentos || 0)} {reserva.assentos === 1 ? 'pessoa' : 'pessoas'}</span>
            </div>
            <div className="info-card">
              <span className="info-label">Reservado em</span>
              <span className="info-value">{formatarData(reserva.reservado_em)}</span>
            </div>
          </div>
        </div>

        {cliente && (
          <div className="detalhes-section">
            <h3>Informações do Cliente</h3>
            <div className="info-grid">
              <div className="info-card">
                <span className="info-label">Nome</span>
                <span className="info-value">{cliente.nome || 'Não informado'}</span>
              </div>
              {cliente.email && (
                <div className="info-card">
                  <span className="info-label">Email</span>
                  <span className="info-value">{cliente.email}</span>
                </div>
              )}
              {cliente.telefone && (
                <div className="info-card">
                  <span className="info-label">Telefone</span>
                  <span className="info-value">{cliente.telefone}</span>
                </div>
              )}
              {cliente.endereco && (
                <div className="info-card full-width">
                  <span className="info-label">Endereço</span>
                  <span className="info-value">{cliente.endereco}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default DetalhesReserva
