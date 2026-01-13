# Sistema de Delivery - Restaurante

Aplicativo web para restaurantes gerenciarem pedidos de delivery em tempo real usando Firebase Firestore.

## 🚀 Funcionalidades

- ✅ Visualização de pedidos em tempo real
- ✅ Detalhes completos de cada pedido
- ✅ Interface moderna e responsiva
- ✅ Atualização automática quando novos pedidos chegam
- ✅ Navegação intuitiva entre lista e detalhes

## 📋 Pré-requisitos

- Node.js (versão 16 ou superior)
- npm ou yarn
- Conta Firebase com projeto Firestore configurado

## 🔧 Instalação

1. Instale as dependências:
```bash
npm install
```

2. Configure o Firebase:
   - Abra o arquivo `src/firebase/config.js`
   - Substitua as credenciais do Firebase pelas suas:
     - apiKey
     - authDomain
     - projectId
     - storageBucket
     - messagingSenderId
     - appId

3. Configure a coleção no Firestore:
   - Crie uma coleção chamada `pedidos` no seu Firestore
   - Cada documento deve ter a seguinte estrutura (exemplo):
     ```json
     {
       "cliente": "João Silva",
       "telefone": "(11) 99999-9999",
       "endereco": "Rua Exemplo, 123",
       "data": Timestamp,
       "status": "pendente",
       "itens": [
         {
           "nome": "Hambúrguer",
           "quantidade": 2,
           "preco": 25.00,
           "descricao": "Hambúrguer artesanal"
         }
       ],
       "subtotal": 50.00,
       "taxaEntrega": 5.00,
       "desconto": 0.00,
       "total": 55.00,
       "observacoes": "Sem cebola"
     }
     ```

## 🏃 Executando o Projeto

Para iniciar o servidor de desenvolvimento:

```bash
npm run dev
```

O aplicativo estará disponível em `http://localhost:5173`

## 📦 Build para Produção

Para criar uma build de produção:

```bash
npm run build
```

Os arquivos serão gerados na pasta `dist/`

## 🎨 Estrutura do Projeto

```
delivery_pedidos/
├── src/
│   ├── components/
│   │   ├── ListaPedidos.jsx      # Lista de todos os pedidos
│   │   ├── ListaPedidos.css
│   │   ├── DetalhesPedido.jsx    # Detalhes de um pedido específico
│   │   └── DetalhesPedido.css
│   ├── firebase/
│   │   └── config.js             # Configuração do Firebase
│   ├── App.jsx                   # Componente principal com rotas
│   ├── App.css
│   ├── main.jsx                  # Ponto de entrada
│   └── index.css                 # Estilos globais
├── index.html
├── package.json
└── vite.config.js
```

## 🔥 Status dos Pedidos

O sistema suporta os seguintes status:
- `pendente` - Pedido recebido, aguardando preparo
- `em_preparo` - Pedido sendo preparado
- `pronto` - Pedido pronto para entrega
- `entregue` - Pedido entregue
- `cancelado` - Pedido cancelado

## 📱 Responsividade

O aplicativo é totalmente responsivo e funciona bem em:
- Desktop
- Tablet
- Mobile

## 🛠️ Tecnologias Utilizadas

- React 18
- React Router DOM
- Firebase Firestore
- Vite
- CSS3

## 📝 Notas

- O aplicativo usa listeners em tempo real do Firestore, então os pedidos são atualizados automaticamente
- Certifique-se de que as regras de segurança do Firestore permitem leitura dos documentos da coleção `pedidos`
