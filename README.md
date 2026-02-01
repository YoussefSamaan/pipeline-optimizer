# Production Planning Optimizer

![Backend Coverage](https://img.shields.io/badge/Backend_Coverage-98%25-brightgreen)
![Frontend Coverage](https://img.shields.io/badge/Frontend_Coverage-98%25-brightgreen)
[![CI](https://github.com/YoussefSamaan/pipeline-optimizer/actions/workflows/ci.yml/badge.svg)](https://github.com/YoussefSamaan/pipeline-optimizer/actions/workflows/ci.yml)
[![Docker](https://github.com/YoussefSamaan/pipeline-optimizer/actions/workflows/docker.yml/badge.svg)](https://github.com/YoussefSamaan/pipeline-optimizer/actions/workflows/docker.yml)

**Production Planning Optimizer** is an interactive **graph-based modeling tool** that solves complex production and workflow logistics. It allows users to visually design pipelines and uses **Linear Programming (LP)** to determine optimal flow rates and production quantities to maximize profit or efficiency.

The system encapsulates a complete optimization lifecycle:
1.  **Modeling**: Drag-and-drop interface to define Sources, Processes, and Sinks.
2.  **Configuration**: Fine-tune capacities, costs, and yield ratios.
3.  **Solver**: Mathematical optimization utilizing Google OR-Tools.
4.  **Result**: Visual feedback on edge flows and node utilization.

> **Target audience:** Supply chain planners, process engineers, and operations researchers.

---

## Screenshots

![Network Design](images/network_design.png)

![Max Profit](images/max_profit.png)

![Optimization Result](images/optimization_result.png)

---

## ⚡️ Try It Out (Local)

Run the full stack immediately—**no external dependencies required**!

### 1) Clone
```bash
git clone https://github.com/YoussefSamaan/pipeline-optimizer.git
cd pipeline-optimizer
```

### 2) Run Backend (Terminal 1)
```bash
./run_backend.sh
```

### 3) Run Frontend (Terminal 2)
```bash
./run_frontend.sh
```
**Open [http://localhost:3000](http://localhost:3000)**, build your graph, and click **Solve**.

> **Note:** Python 3.11+ and Node.js 18+ are required.
> *   **No Database needed** (Stateless architecture).
> *   **No API Keys needed**.

---

## ✨ Features

- **Visual Graph Editor**: Interactive UI using React Flow for designing production networks.
- **Multi-Objective Optimization**: Maximize Profit, Consumption, or Production.
- **Constraint Modeling**: Define supply caps, process steps, yields, and edge capacities.
- **Real-time Validation**: Instant feedback on graph validity before solving.
- **Stateless Solver**: Efficient, scalable backend design using Google OR-Tools.
- **Exceptional Quality**: **98% Backend** and **98% Frontend** test coverage.

---

## 🏗 Design Patterns & Architecture

### Backend (FastAPI / Python)
*   **Solver Strategy**: The `solvers` module uses a strategy pattern to allow swapping optimization algorithms (e.g., LP vs. MIP) without changing the API contract.
*   **Domain-Driven Design**: Strict Pydantic models in `app/domain` enforce graph validity before it ever reaches the solver.
*   **Statelessness**: The system is designed to be purely functional—Input Graph → Output Result—eliminating state synchronization issues.

### Frontend (React / Vite)
*   **Global State (Zustand)**: Decouples the complex graph state (nodes, edges, parameters) from the UI components.
*   **Custom Hooks**: Logic for graph manipulation and API interaction is encapsulated in hooks.
*   **Component Composition**: UI built with atomic components for the toolbar, properties panel, and canvas.

---

## 🚀 Workflow

```mermaid
graph TD
    subgraph "Frontend (Interactive)"
        User[User] -->|Draws| Graph[React Flow Graph]
        Graph -->|Configures| Store[Zustand Store]
        Store -->|Submits| API_Req(JSON Payload)
    end

    subgraph "Backend (Optimization)"
        API_Req -->|Validates| Schema{Domain Schema}
        Schema -->|Builds| LP[Linear Model]
        LP -->|Solves| OR[OR-Tools Solver]
        OR -->|Returns| API_Res(Optimal Flow)
    end

    API_Res -->|Updates| Graph
```

1.  **Design**: User builds the production graph visually.
2.  **Submit**: Frontend serializes the graph into a standardized JSON payload.
3.  **Validate**: Backend enforces strict domain rules (e.g., no negative costs, valid structure).
4.  **Solve**: The LP solver finds the mathematically optimal configuration for the given objective.
5.  **Visualize**: Result flows are annotated onto the graph edges and nodes.

---

## 🔌 API

### Primary Endpoint
`POST /v1/solve`

**Request:**
```json
{
  "nodes": [
    { "id": "src1", "type": "source", "source": { "commodity": "Water", "supply_cap": 100 } },
    { "id": "sink1", "type": "sink", "sink": { "commodity": "Water", "demand_cap": 100 } }
  ],
  "edges": [
    { "id": "e1", "u": "src1", "v": "sink1", "commodity": "Water" }
  ],
  "options": {
    "objective": { "kind": "max_profit" }
  }
}
```

**Response:**
```json
{
  "status": "optimal",
  "objective_value": 0.0,
  "edge_flows": { "e1": 100.0 },
  "process_runs": {},
  "sink_delivered": { "sink1": 100.0 }
}
```

### Utility Endpoints
*   `GET /health` — System status

---

## 🐳 Docker

A `docker-compose.yml` is included to spin up the full stack.

```bash
docker compose up --build
```
Starts:
* Frontend: http://localhost:3000
* Backend: http://localhost:8000

---

## ⚙️ Configuration

### Root Config
A `config.yml` file at the root manages development settings (ports, linter thresholds) for both services.

### Environment Variables
*   **Frontend**: `NEXT_PUBLIC_BACKEND_URL` (Defaults to localhost:8000).
*   **Backend**: 
    *   `PORT`: Port configuration (default 8000).

---

## 🧪 Development Workflow

### Backend
```bash
./run_backend.sh test   # Run full test suite (Pytest)
./run_backend.sh fix    # Auto-fix linting (Ruff)
./run_backend.sh run    # Start server
```

### Frontend
```bash
./run_frontend.sh test  # Run tests (Vitest)
./run_frontend.sh fix   # Fix linting
./run_frontend.sh run   # Start dev server
```

---

## 📂 Repo Structure

```txt
pipeline-optimizer/
├── backend/            # FastAPI, OR-Tools Solver
│   ├── app/
│   │   ├── api/            # API Routers
│   │   ├── domain/         # Pydantic Schemas & Validation
│   │   ├── solvers/        # Optimization Logic (LP)
│   │   ├── core/           # Error Handling & Config
│   │   └── main.py         # App Entrypoint
│   └── tests/              # 98% Coverage Suite
├── frontend/           # React + Vite
│   ├── src/
│   │   ├── components/     # UI Components
│   │   ├── store/          # Zustand State Management
│   │   └── utils/          # Graph Helpers
│   └── tests/              # 98% Coverage Suite
├── run_backend.sh          # Backend Setup/Test/Run Script
├── run_frontend.sh         # Frontend Setup/Test/Run Script
└── config.yml              # Central Dev Config
```
