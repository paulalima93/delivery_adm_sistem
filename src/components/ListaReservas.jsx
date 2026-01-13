import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { collection, query, onSnapshot, doc, getDoc, updateDoc } from 'firebase/firestore'
import { db } from '../firebase/config'
import './ListaReservas.css'

function ListaReservas() {
  const [reservas, setReservas] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    console.log('ListaReservas: Iniciando busca de reservas...')
    
    let unsubscribe = null

    try {
      // Buscar sem orderBy para evitar problemas de índice
      const q = query(collection(db, 'reservas'))

      unsubscribe = onSnapshot(
        q,
        async (snapshot) => {
          console.log('ListaReservas: Snapshot recebido, documentos:', snapshot.docs.length)
          
          try {
            const reservasData = []
            
            // Processar cada reserva
            for (const docSnapshot of snapshot.docs) {
              try {
                const reservaData = {
                  id: docSnapshot.id,
                  ...docSnapshot.data()
                }

                // Buscar dados do cliente na coleção usuarios usando o uid
                if (reservaData.uid) {
                  try {
                    const clienteRef = doc(db, 'usuarios', reservaData.uid)
                    const clienteSnap = await getDoc(clienteRef)
                    
                    if (clienteSnap.exists()) {
                      reservaData.cliente = clienteSnap.data()
                    }
                  } catch (clienteErr) {
                    console.warn('Erro ao buscar dados do cliente:', clienteErr)
                  }
                }

                reservasData.push(reservaData)
              } catch (docErr) {
                console.warn('Erro ao processar documento:', docErr)
              }
            }

            // Verificar e concluir automaticamente reservas passadas
            // IMPORTANTE: Usa os campos "data" e "hora" (data/hora da reserva), não "reservado_em" (quando foi criada)
            const agora = new Date()
            const reservasParaConcluir = []
            
            for (const reserva of reservasData) {
              // Só verifica reservas não concluídas que tenham data e hora da reserva
              if (!reserva.concluido && reserva.data && reserva.hora) {
                try {
                  // Parse da data da reserva (formato: "30/10/2025")
                  const dataParts = String(reserva.data).split('/')
                  if (dataParts.length === 3) {
                    const [dia, mes, ano] = dataParts
                    // Parse da hora da reserva (formato: "23:45:00" ou "23:45")
                    const horaParts = String(reserva.hora).split(':')
                    if (horaParts.length >= 2) {
                      const horas = parseInt(horaParts[0]) || 0
                      const minutos = parseInt(horaParts[1]) || 0
                      
                      // Criar objeto Date com a data e hora da reserva
                      const dataHoraReserva = new Date(parseInt(ano), parseInt(mes) - 1, parseInt(dia), horas, minutos)
                      // Adicionar 30 minutos de tolerância após a data/hora da reserva
                      const dataLimite = new Date(dataHoraReserva.getTime() + 30 * 60 * 1000)
                      
                      // Se a data atual passou da data/hora da reserva + 30min, marcar para concluir
                      if (agora > dataLimite) {
                        reservasParaConcluir.push(reserva.id)
                      }
                    }
                  }
                } catch (err) {
                  console.warn('Erro ao verificar data/hora da reserva:', err)
                }
              }
            }
            
            // Concluir reservas automaticamente (sem await para não bloquear)
            if (reservasParaConcluir.length > 0) {
              reservasParaConcluir.forEach(async (reservaId) => {
                try {
                  const reservaRef = doc(db, 'reservas', reservaId)
                  await updateDoc(reservaRef, {
                    concluido: true,
                    concluidoEm: new Date(),
                    concluidoAutomaticamente: true
                  })
                  console.log('Reserva concluída automaticamente:', reservaId)
                } catch (err) {
                  console.error('Erro ao concluir reserva automaticamente:', err)
                }
              })
            }

            // Ordenar manualmente por reservado_em se disponível
            if (reservasData.length > 0) {
              reservasData.sort((a, b) => {
                try {
                  const dateA = a.reservado_em?.toDate ? a.reservado_em.toDate() : (a.reservado_em ? new Date(a.reservado_em) : new Date(0))
                  const dateB = b.reservado_em?.toDate ? b.reservado_em.toDate() : (b.reservado_em ? new Date(b.reservado_em) : new Date(0))
                  return dateB - dateA
                } catch {
                  return 0
                }
              })
            }

            console.log('ListaReservas: Reservas processadas:', reservasData.length)
            setReservas(reservasData)
            setLoading(false)
            setError(null)
          } catch (processErr) {
            console.error('Erro ao processar reservas:', processErr)
            setError(`Erro ao processar dados: ${processErr.message || 'Erro desconhecido'}`)
            setLoading(false)
          }
        },
        (err) => {
          console.error('Erro no listener de reservas:', err)
          setError(`Erro ao carregar reservas: ${err.message || 'Verifique a configuração do Firebase.'}`)
          setLoading(false)
        }
      )
    } catch (err) {
      console.error('Erro ao configurar listener:', err)
      setError(`Erro ao conectar: ${err.message || 'Erro desconhecido'}`)
      setLoading(false)
    }

    // Limpar listener ao desmontar
    return () => {
      if (unsubscribe) {
        console.log('ListaReservas: Limpando listener')
        unsubscribe()
      }
    }
  }, [navigate])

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

  const marcarComoConcluida = async (reservaId, e) => {
    e.stopPropagation() // Impede que o clique no botão navegue para detalhes
    
    try {
      const reservaRef = doc(db, 'reservas', reservaId)
      await updateDoc(reservaRef, {
        concluido: true,
        concluidoEm: new Date()
      })
      console.log('Reserva marcada como concluída:', reservaId)
    } catch (err) {
      console.error('Erro ao marcar reserva como concluída:', err)
      alert('Erro ao marcar reserva como concluída. Tente novamente.')
    }
  }

  // Separar reservas em concluídas e não concluídas
  const reservasPendentes = reservas.filter(r => !r.concluido)
  const reservasConcluidas = reservas.filter(r => r.concluido)

  // Garantir que sempre renderiza algo
  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Carregando reservas...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="error-container">
        <p className="error-message">{error}</p>
        <p className="error-hint">
          Certifique-se de que as credenciais do Firebase estão configuradas corretamente em <code>src/firebase/config.js</code>
        </p>
        <p className="error-hint" style={{ marginTop: '1rem', fontSize: '0.8rem', color: '#999' }}>
          Verifique o console do navegador para mais detalhes do erro.
        </p>
        <button className="btn-voltar-home" onClick={() => navigate('/')} style={{ marginTop: '1rem' }}>
          ← Voltar para Home
        </button>
      </div>
    )
  }

  return (
    <div className="lista-reservas">
      <div className="lista-header">
        <button className="btn-voltar-home" onClick={() => navigate('/')}>
          ← Voltar
        </button>
        <h2>Reservas de Mesas</h2>
        <span className="reservas-count">{reservas.length} reserva(s)</span>
      </div>

      {reservas.length === 0 ? (
        <div className="empty-state">
          <p>📭 Nenhuma reserva encontrada</p>
          <p className="empty-hint">As reservas aparecerão aqui quando forem criadas no sistema.</p>
        </div>
      ) : (
        <>
          {/* Reservas Pendentes */}
          {reservasPendentes.length > 0 && (
            <div className="reservas-section">
              <h3 className="section-title">📅 Reservas Pendentes ({reservasPendentes.length})</h3>
              <div className="reservas-grid">
                {reservasPendentes.map((reserva) => (
                  <div
                    key={reserva.id}
                    className="reserva-card"
                    onClick={() => navigate(`/reserva/${reserva.id}`)}
                  >
                    <div className="reserva-header">
                      <span className="reserva-id">Reserva #{reserva.id.slice(0, 8)}</span>
                      <span className="reserva-badge">
                        {String(reserva.assentos || 0)} {reserva.assentos === 1 ? 'pessoa' : 'pessoas'}
                      </span>
                    </div>
                    
                    <div className="reserva-info">
                      <div className="info-item">
                        <span className="info-label">Cliente:</span>
                        <span className="info-value">{reserva.cliente?.nome || 'Não informado'}</span>
                      </div>
                      <div className="info-item">
                        <span className="info-label">Data da Reserva:</span>
                        <span className="info-value">{formatarDataReserva(reserva.data)}</span>
                      </div>
                      <div className="info-item">
                        <span className="info-label">Horário:</span>
                        <span className="info-value">{formatarHora(reserva.hora)}</span>
                      </div>
                      <div className="info-item">
                        <span className="info-label">Reservado em:</span>
                        <span className="info-value">{formatarData(reserva.reservado_em)}</span>
                      </div>
                    </div>

                    <div className="reserva-footer">
                      <button
                        className="btn-concluir"
                        onClick={(e) => marcarComoConcluida(reserva.id, e)}
                      >
                        ✓ Concluir Reserva
                      </button>
                      <span className="ver-detalhes">Clique no card para ver detalhes →</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Reservas Concluídas */}
          {reservasConcluidas.length > 0 && (
            <div className="reservas-section">
              <h3 className="section-title">✅ Reservas Concluídas ({reservasConcluidas.length})</h3>
              <div className="reservas-grid">
                {reservasConcluidas.map((reserva) => (
                  <div
                    key={reserva.id}
                    className="reserva-card reserva-concluida"
                    onClick={() => navigate(`/reserva/${reserva.id}`)}
                  >
                    <div className="reserva-header">
                      <span className="reserva-id">Reserva #{reserva.id.slice(0, 8)}</span>
                      <span className="reserva-badge concluido-badge">
                        ✓ Concluída
                      </span>
                    </div>
                    
                    <div className="reserva-info">
                      <div className="info-item">
                        <span className="info-label">Cliente:</span>
                        <span className="info-value">{reserva.cliente?.nome || 'Não informado'}</span>
                      </div>
                      <div className="info-item">
                        <span className="info-label">Data da Reserva:</span>
                        <span className="info-value">{formatarDataReserva(reserva.data)}</span>
                      </div>
                      <div className="info-item">
                        <span className="info-label">Horário:</span>
                        <span className="info-value">{formatarHora(reserva.hora)}</span>
                      </div>
                      {reserva.concluidoEm && (
                        <div className="info-item">
                          <span className="info-label">Concluída em:</span>
                          <span className="info-value">{formatarData(reserva.concluidoEm)}</span>
                        </div>
                      )}
                      {reserva.concluidoAutomaticamente && (
                        <div className="info-item">
                          <span className="info-label" style={{ fontStyle: 'italic', color: '#666' }}>
                            (Concluída automaticamente)
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="reserva-footer">
                      <span className="ver-detalhes">Clique no card para ver detalhes →</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default ListaReservas
