import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { collection, query, orderBy, onSnapshot, doc, getDoc, updateDoc } from 'firebase/firestore'
import { db } from '../firebase/config'
import './ListaPedidos.css'

function ListaPedidos() {
  const [pedidos, setPedidos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    // Consulta para buscar pedidos ordenados por data (mais recentes primeiro)
    const q = query(
      collection(db, 'pedidos'),
      orderBy('data', 'desc')
    )

    // Listener em tempo real
    const unsubscribe = onSnapshot(
      q,
      async (snapshot) => {
        const pedidosData = []
        
        // Processar cada pedido e buscar dados do cliente
        for (const docSnapshot of snapshot.docs) {
          const pedidoData = {
            id: docSnapshot.id,
            ...docSnapshot.data()
          }

          // Buscar dados do cliente na coleção usuarios usando o uid
          if (pedidoData.uid) {
            try {
              const clienteRef = doc(db, 'usuarios', pedidoData.uid)
              const clienteSnap = await getDoc(clienteRef)
              
              if (clienteSnap.exists()) {
                pedidoData.cliente = clienteSnap.data()
              }
            } catch (err) {
              console.error('Erro ao buscar dados do cliente:', err)
            }
          }

          pedidosData.push(pedidoData)
        }

        setPedidos(pedidosData)
        setLoading(false)
        setError(null)
      },
      (err) => {
        console.error('Erro ao buscar pedidos:', err)
        setError('Erro ao carregar pedidos. Verifique a configuração do Firebase.')
        setLoading(false)
      }
    )

    // Limpar listener ao desmontar
    return () => unsubscribe()
  }, [])

  const formatarData = (timestamp) => {
    if (!timestamp) return 'Data não disponível'
    
    // Se for um timestamp do Firestore
    if (timestamp.toDate) {
      const date = timestamp.toDate()
      return date.toLocaleString('pt-BR')
    }
    
    // Se for uma string ou outro formato
    const date = new Date(timestamp)
    return date.toLocaleString('pt-BR')
  }

  const getDeliveryColor = (delivery) => {
    const deliveryColors = {
      'Entregar': '#2196f3',
      'Retirar': '#4caf50',
      'Delivery': '#2196f3',
      'Takeout': '#4caf50'
    }
    return deliveryColors[delivery] || '#667eea'
  }

  const getDeliveryLabel = (delivery) => {
    return delivery || 'Não informado'
  }

  const marcarComoConcluido = async (pedidoId, e) => {
    e.stopPropagation() // Impede que o clique no botão navegue para detalhes
    
    try {
      const pedidoRef = doc(db, 'pedidos', pedidoId)
      await updateDoc(pedidoRef, {
        concluido: true,
        concluidoEm: new Date()
      })
      console.log('Pedido marcado como concluído:', pedidoId)
    } catch (err) {
      console.error('Erro ao marcar pedido como concluído:', err)
      alert('Erro ao marcar pedido como concluído. Tente novamente.')
    }
  }

  // Separar pedidos em concluídos e não concluídos
  const pedidosPendentes = pedidos.filter(p => !p.concluido)
  const pedidosConcluidos = pedidos.filter(p => p.concluido)

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Carregando pedidos...</p>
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
      </div>
    )
  }

  return (
    <div className="lista-pedidos">
      <div className="lista-header">
        <button className="btn-voltar-home" onClick={() => navigate('/')}>
          ← Voltar
        </button>
        <h2>Pedidos Recebidos</h2>
        <span className="pedidos-count">{pedidos.length} pedido(s)</span>
      </div>

      {pedidos.length === 0 ? (
        <div className="empty-state">
          <p>📭 Nenhum pedido encontrado</p>
          <p className="empty-hint">Os pedidos aparecerão aqui quando forem criados no sistema.</p>
        </div>
      ) : (
        <>
          {/* Pedidos Pendentes */}
          {pedidosPendentes.length > 0 && (
            <div className="pedidos-section">
              <h3 className="section-title">📦 Pedidos a {pedidosPendentes[0]?.delivery === 'Retirar' ? 'Retirar' : 'Entregar'} ({pedidosPendentes.length})</h3>
              <div className="pedidos-grid">
                {pedidosPendentes.map((pedido) => (
                  <div
                    key={pedido.id}
                    className="pedido-card"
                    onClick={() => navigate(`/pedido/${pedido.id}`)}
                  >
                    <div className="pedido-header">
                      <span className="pedido-id">Pedido #{pedido.id.slice(0, 8)}</span>
                      <span
                        className="pedido-status"
                        style={{ backgroundColor: getDeliveryColor(pedido.delivery) }}
                      >
                        {getDeliveryLabel(pedido.delivery)}
                      </span>
                    </div>
                    
                    <div className="pedido-info">
                      <div className="info-item">
                        <span className="info-label">Cliente:</span>
                        <span className="info-value">{pedido.cliente?.nome || 'Não informado'}</span>
                      </div>
                      <div className="info-item">
                        <span className="info-label">Data:</span>
                        <span className="info-value">{formatarData(pedido.data)}</span>
                      </div>
                      {pedido.formaPagamento && (
                        <div className="info-item">
                          <span className="info-label">Pagamento:</span>
                          <span className="info-value">{pedido.formaPagamento}</span>
                        </div>
                      )}
                      {pedido.total && (
                        <div className="info-item">
                          <span className="info-label">Total:</span>
                          <span className="info-value total">R$ {pedido.total.toFixed(2)}</span>
                        </div>
                      )}
                      {pedido.itens && (
                        <div className="info-item">
                          <span className="info-label">Itens:</span>
                          <span className="info-value">{pedido.itens.length} item(ns)</span>
                        </div>
                      )}
                    </div>

                    <div className="pedido-footer">
                      <button
                        className="btn-concluir"
                        onClick={(e) => marcarComoConcluido(pedido.id, e)}
                      >
                        ✓ Concluir Pedido
                      </button>
                      <span className="ver-detalhes">Clique no card para ver detalhes →</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Pedidos Concluídos */}
          {pedidosConcluidos.length > 0 && (
            <div className="pedidos-section">
              <h3 className="section-title">✅ Pedidos Concluídos ({pedidosConcluidos.length})</h3>
              <div className="pedidos-grid">
                {pedidosConcluidos.map((pedido) => (
                  <div
                    key={pedido.id}
                    className="pedido-card pedido-concluido"
                    onClick={() => navigate(`/pedido/${pedido.id}`)}
                  >
                    <div className="pedido-header">
                      <span className="pedido-id">Pedido #{pedido.id.slice(0, 8)}</span>
                      <span className="pedido-status concluido-badge">
                        ✓ Concluído
                      </span>
                    </div>
                    
                    <div className="pedido-info">
                      <div className="info-item">
                        <span className="info-label">Cliente:</span>
                        <span className="info-value">{pedido.cliente?.nome || 'Não informado'}</span>
                      </div>
                      <div className="info-item">
                        <span className="info-label">Data:</span>
                        <span className="info-value">{formatarData(pedido.data)}</span>
                      </div>
                      {pedido.concluidoEm && (
                        <div className="info-item">
                          <span className="info-label">Concluído em:</span>
                          <span className="info-value">{formatarData(pedido.concluidoEm)}</span>
                        </div>
                      )}
                      {pedido.total && (
                        <div className="info-item">
                          <span className="info-label">Total:</span>
                          <span className="info-value total">R$ {pedido.total.toFixed(2)}</span>
                        </div>
                      )}
                    </div>

                    <div className="pedido-footer">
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

export default ListaPedidos
