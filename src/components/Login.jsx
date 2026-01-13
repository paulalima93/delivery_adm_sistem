import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
// Adicionei signOut aqui
import { signInWithEmailAndPassword, signOut } from 'firebase/auth'
// Importe doc e getDoc para ler o banco, e db da sua config
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from '../firebase/config'
import { useAuth } from '../contexts/AuthContext'
import './Login.css'

function Login() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Redirecionar se já estiver logado
  useEffect(() => {
    if (user) {
      navigate('/', { replace: true })
    }
  }, [user, navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      // 1. Tenta fazer o login na autenticação
      const userCredential = await signInWithEmailAndPassword(auth, email, senha)
      const uid = userCredential.user.uid

      // 2. Verifica se o usuário tem dados na coleção de clientes no Firestore
      // IMPORTANTE: Troque 'users' pelo nome da coleção onde ficam seus clientes (ex: 'clientes', 'customers')
      const docRef = doc(db, 'usuarios', uid) 
      const docSnap = await getDoc(docRef)

      // 3. Lógica de bloqueio
      if (docSnap.exists()) {
        // Se o documento existe, significa que é um cliente comum.
        // Devemos deslogar imediatamente e impedir o acesso.
        await signOut(auth)
        throw new Error('access-denied-client')
      }

      // Se chegou aqui, não tem documento no banco (logo, é Admin), o login segue.
      console.log('Login de Administrador realizado com sucesso')
      
    } catch (err) {
      console.error('Erro ao fazer login:', err)
      let errorMessage = 'Erro ao fazer login. Tente novamente.'
      
      // Tratamento de erros
      if (err.message === 'access-denied-client') {
        errorMessage = 'Acesso negado. Esta área é restrita a administradores.'
      } else {
        switch (err.code) {
          case 'auth/user-not-found':
          case 'auth/wrong-password': // Por segurança, mensagens genéricas são melhores
            errorMessage = 'Email ou senha incorretos.'
            break
          case 'auth/invalid-email':
            errorMessage = 'Email inválido.'
            break
          case 'auth/user-disabled':
            errorMessage = 'Usuário desabilitado.'
            break
          case 'auth/too-many-requests':
            errorMessage = 'Muitas tentativas. Tente novamente mais tarde.'
            break
          default:
            errorMessage = err.message || errorMessage
        }
      }
      
      setError(errorMessage)
      setLoading(false) // Garante que o loading pare se der erro
    }
    // Nota: Se der tudo certo, o useEffect lá em cima vai redirecionar, 
    // então não precisamos setar loading false no sucesso para evitar flash de tela.
  }

  return (
    <div className="login-container">
      <div className="login-box">
        <div className="login-header">
          <h1>🍽️ Sistema de Delivery</h1>
          <p>Área do Administrador</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          {error && (
            <div className="login-error">
              <span>⚠️</span>
              <p>{error}</p>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              required
              disabled={loading}
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label htmlFor="senha">Senha</label>
            <input
              type="password"
              id="senha"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Digite sua senha"
              required
              disabled={loading}
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            className="btn-login"
            disabled={loading}
          >
            {loading ? 'Verificando...' : 'Entrar'}
          </button>
        </form>

        <div className="login-footer">
          <p>Acesso restrito a administradores</p>
        </div>
      </div>
    </div>
  )
}

export default Login