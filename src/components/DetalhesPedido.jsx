import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../firebase/config'
import './DetalhesPedido.css'

function DetalhesPedido() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [pedido, setPedido] = useState(null)
  const [cliente, setCliente] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const buscarPedido = async () => {
      try {
        const pedidoRef = doc(db, 'pedidos', id)
        const pedidoSnap = await getDoc(pedidoRef)

        if (pedidoSnap.exists()) {
          const pedidoData = {
            id: pedidoSnap.id,
            ...pedidoSnap.data()
          }
          
          setPedido(pedidoData)

          // Buscar dados do cliente na coleção usuarios usando o uid
          if (pedidoData.uid) {
            try {
              const clienteRef = doc(db, 'usuarios', pedidoData.uid)
              const clienteSnap = await getDoc(clienteRef)
              
              if (clienteSnap.exists()) {
                setCliente(clienteSnap.data())
              }
            } catch (err) {
              console.error('Erro ao buscar dados do cliente:', err)
            }
          }
        } else {
          setError('Pedido não encontrado')
        }
        setLoading(false)
      } catch (err) {
        console.error('Erro ao buscar pedido:', err)
        setError('Erro ao carregar detalhes do pedido')
        setLoading(false)
      }
    }

    if (id) {
      buscarPedido()
    }
  }, [id])

  const formatarData = (timestamp) => {
    if (!timestamp) return 'Data não disponível'
    
    if (timestamp.toDate) {
      const date = timestamp.toDate()
      return date.toLocaleString('pt-BR')
    }
    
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

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Carregando detalhes do pedido...</p>
      </div>
    )
  }

  if (error || !pedido) {
    return (
      <div className="error-container">
        <p className="error-message">{error || 'Pedido não encontrado'}</p>
        <button className="btn-voltar" onClick={() => navigate('/')}>
          ← Voltar para lista
        </button>
      </div>
    )
  }

  return (
    <div className="detalhes-pedido">
      <div className="detalhes-header">
        <button className="btn-voltar" onClick={() => navigate('/')}>
          ← Voltar
        </button>
        <h2>Detalhes do Pedido</h2>
        <span
          className="pedido-status-badge"
          style={{ backgroundColor: getDeliveryColor(pedido.delivery) }}
        >
          {getDeliveryLabel(pedido.delivery)}
        </span>
      </div>

      <div className="detalhes-content">
        <div className="detalhes-section">
          <h3>Informações do Pedido</h3>
          <div className="info-grid">
            <div className="info-card">
              <span className="info-label">ID do Pedido</span>
              <span className="info-value">{pedido.id}</span>
            </div>
            <div className="info-card">
              <span className="info-label">Data/Hora</span>
              <span className="info-value">{formatarData(pedido.data)}</span>
            </div>
            {pedido.formaPagamento && (
              <div className="info-card">
                <span className="info-label">Forma de Pagamento</span>
                <span className="info-value">{pedido.formaPagamento}</span>
              </div>
            )}
            {pedido.delivery && (
              <div className="info-card">
                <span className="info-label">Tipo de Entrega</span>
                <span className="info-value">{pedido.delivery}</span>
              </div>
            )}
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

        {pedido.itens && pedido.itens.length > 0 && (
          <div className="detalhes-section">
            <h3>Itens do Pedido</h3>
            <div className="itens-list">
              {pedido.itens.map((item, index) => (
                <div key={index} className="item-card">
                  <div className="item-header">
                    <span className="item-nome">{item.nome || `Item ${index + 1}`}</span>
                    {item.quantidade && (
                      <span className="item-quantidade">Qtd: {item.quantidade}</span>
                    )}
                  </div>
                  {item.descricao && (
                    <p className="item-descricao">{item.descricao}</p>
                  )}
                  <div className="item-footer">
                    {item.preco && (
                      <span className="item-preco">R$ {item.preco.toFixed(2)} cada</span>
                    )}
                    {item.total && (
                      <span className="item-subtotal">
                        Total: R$ {item.total.toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="detalhes-section">
          <h3>Resumo Financeiro</h3>
          <div className="resumo-financeiro">
            {pedido.subtotal && (
              <div className="resumo-item">
                <span>Subtotal</span>
                <span>R$ {pedido.subtotal.toFixed(2)}</span>
              </div>
            )}
            {pedido.deliveryCost && (
              <div className="resumo-item">
                <span>Custo de Entrega</span>
                <span>R$ {pedido.deliveryCost.toFixed(2)}</span>
              </div>
            )}
            <div className="resumo-item total">
              <span>Total</span>
              <span>R$ {pedido.total ? pedido.total.toFixed(2) : '0.00'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default DetalhesPedido
