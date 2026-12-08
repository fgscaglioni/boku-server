# Boku Server

Servidor Node.js para o jogo Boku (ataque e defesa em tabuleiro hexagonal).

## Requisitos

- Node.js >= 20.0.0
- npm

## Instalação

```bash
npm install
npm run build
```

## Scripts

| Script | Descrição |
|--------|-----------|
| `npm run dev` | Desenvolvimento com hot reload |
| `npm run build` | Compila TypeScript |
| `npm run start` | Inicia servidor em produção |
| `npm run test` | Executa testes unitários |
| `npm run lint` | Verifica linting |
| `npm run lint:fix` | Corrige linting automaticamente |

## Porta padrão

Porta 3000 (configurável via `SERVER_PORT` env var).

## Endpoints API

### Rest API

| Endpoint | Método | Descrição |
|----------|--------|-------------|
| `/game_status?room={id}` | GET | Status do jogo (turno, tabuleiro, movimento) |
| `/is_my_turn?room={id}&player={1|2}` | GET | Verifica se é turno do jogador |
| `/player?room={id}` | GET | Retorna próximo jogador |
| `/board?room={id}` | GET | Retorna tabuleiro |
| `/final?room={id}` | GET | Verifica se jogo terminou |
| `/available_moviments?room={id}` | GET | Move disponíveis |
| `/num_movimentos?room={id}` | GET | Número de movimentos |
| `/last_move?room={id}` | GET | Último movimento |
| `/restart?room={id}` | GET | Reinicia jogo |
| `/move?room={id}&coluna={n}&linha={n}&player={1|2}` | GET | Executa movimento |

### WebSocket Events

**Cliente → Servidor**

| Evento | Payload | Descrição |
|--------|---------|-------------|
| `create_room` | `{ room: string }` | Cria nova sala |
| `join_room` | `{ room: string }` | Entra em sala existente |
| `disconnect` | - | Desconexão |

**Servidor → Cliente**

| Evento | Payload | Descrição |
|--------|---------|-------------|
| `room_status` | `{ code, message }` | Status da sala |
| `rooms` | `{ rooms: string[] }` | Lista de salas |
| `player_connected` | `1 \| 2` | ID do jogador |
| `player_left` | `{ socket_id }` | Jogador desconectado |
| `update` | - | Atualiza jogo |

## OpenAPI Specification

```yaml
openapi: 3.0.3
info:
  title: Boku Game API
  version: 2.0.0
  description: Server API for Boku board game
servers:
  - url: http://localhost:3000
paths:
  /game_status:
    get:
      summary: Get game status
      parameters:
        - name: room
          in: query
          required: false
          schema:
            type: string
      responses:
        '200':
          description: Game status
          content:
            application/json:
              schema:
                type: object
                properties:
                  player:
                    type: integer
                    enum: [1, 2]
                  board:
                    type: array
                    items:
                      type: array
                      items:
                        type: integer
                        enum: [0, 1, 2]
                  final:
                    type: integer
                    nullable: true
                  available_moviments:
                    type: object
                    properties:
                      waitingRemoval:
                        type: boolean
                      positions:
                        type: array
                        items:
                          type: object
                          properties:
                            column:
                              type: integer
                            line:
                              type: integer
                  num_movimentos:
                    type: integer
                  last_move:
                    type: object
                    properties:
                      column:
                        type: integer
                      line:
                        type: integer
        '404':
          description: Room not found
  /is_my_turn:
    get:
      summary: Check if it's player's turn
      parameters:
        - name: room
          in: query
          required: false
          schema:
            type: string
        - name: player
          in: query
          required: false
          schema:
            type: integer
            enum: [1, 2]
      responses:
        '200':
          description: Boolean indicating turn
          content:
            application/json:
              schema:
                type: boolean
  /board:
    get:
      summary: Get game board
      parameters:
        - name: room
          in: query
          required: false
          schema:
            type: string
      responses:
        '200':
          description: Game board
          content:
            application/json:
              schema:
                type: array
                items:
                  type: array
                  items:
                    type: integer
                    enum: [0, 1, 2]
        '404':
          description: Room not found
  /move:
    get:
      summary: Make a move
      parameters:
        - name: room
          in: query
          required: false
          schema:
            type: string
        - name: coluna
          in: query
          required: true
          schema:
            type: integer
        - name: linha
          in: query
          required: true
          schema:
            type: integer
        - name: player
          in: query
          required: true
          schema:
            type: integer
            enum: [1, 2]
      responses:
        '200':
          description: Move result
          content:
            application/json:
              schema:
                type: array
                items:
                  - type: integer
                  - type: string
        '400':
          description: Invalid parameters
```

## Frontend

O frontend é implementado em JavaScript vanilla moderno:

- **Framework**: Vanilla JS (sem jQuery, sem React, sem frameworks)
- **Build**: TypeScript para API server-side, frontend servido como assets estáticos
- **WebSocket**: Inclui socket.io-client embutido no build
- **Sem CDN**: Todos os assets são servidos localmente

## Docker Compose

O projeto usa Docker Compose para orquestrar backend e frontend:

```bash
docker-compose up --build
```

### Local Development

```
boku-server/
├── backend/           # Servidor Node.js/Express
│   ├── src/           # Código fonte (inclui core do jogo)
│   │   ├── core/      # Lógica do jogo Boku (compartilhada)
│   │   ├── routes/    # API REST e WebSocket
│   │   └── __tests__/  # Testes unitários (80 testes)
│   └── Dockerfile    # Multi-stage: builder → runner
├── frontend/          # Cliente (Vite + React)
│   ├── src/           # Código fonte React
│   ├── public/        # Arquivos estáticos
│   └── Dockerfile    # Build estático
├── docker-compose.yml # Orquestração (backend:3000, frontend:5173)
└── README.md
```

### Desenvolvimento

```bash
# Instalar dependências (raiz + workspaces)
npm install

# Desenvolvimento
npm run dev          # Ambos backend e frontend
npm run build        # Builds de ambos
npm run test         # Todos os testes
```

### Scripts por Workspace

```bash
# Apenas backend
cd backend && npm run dev
cd backend && npm run build
cd backend && npm run test

# Apenas frontend
cd frontend && npm run dev
cd frontend && npm run build
```

## Licença

ISC