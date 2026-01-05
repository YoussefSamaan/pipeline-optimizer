# Pipeline Optimizer

An interactive graph-based optimizer for production planning and workflow optimization. Build a pipeline as a directed graph, configure parameters, and solve for optimal flows and production quantities using linear programming.

## What You Can Model

- **Cooking recipes**: ingredients → processes → dishes
- **Factorio-style factories**: miners/furnaces/assemblers → intermediate items → products
- **API dependency graphs**: services → downstream dependencies → throughput analysis
- **Supply chains**: suppliers → processors → distribution → demand

## Features

- **Visual Graph Editor**: Add Source, Process, and Sink nodes with drag-and-drop
- **Edge Connections**: Connect nodes with edges that carry commodities
- **Parameter Editing**: Click any node to edit its properties (costs, capacities, recipes)
- **LP Optimization**: Solve for maximum profit using OR-Tools linear solver
- **Results Visualization**: View optimal flows on edges and run quantities on nodes

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React, TypeScript, React Flow, Zustand |
| **Backend** | FastAPI (Python), OR-Tools |
| **Styling** | Tailwind CSS |

## Quick Start

### Prerequisites

- Node.js 18+
- Python 3.11+

### Running the Application

1. **Clone the repository**
   ```bash
   git clone https://github.com/YoussefSamaan/pipeline-optimizer.git
   cd pipeline-optimizer
   ```

2. **Start the Backend**
   ```bash
   ./run_backend.sh
   ```
   API available at `http://localhost:8000`

3. **Start the Frontend**
   ```bash
   ./run_frontend.sh
   ```
   App available at `http://localhost:3000`

## Usage

1. **Add Nodes**: Use the toolbar to add Source, Process, or Sink nodes
2. **Connect Nodes**: Drag from node handles to create edges
3. **Edit Parameters**: Click a node to expand and edit its properties
4. **Solve**: Click the "Solve" button to run the optimizer
5. **View Results**: Nodes and edges update with optimal quantities and flows

## Project Structure

```
pipeline-optimizer/
├── frontend/                 # React + TypeScript frontend
│   ├── src/
│   │   ├── components/       # React Flow nodes, edges, toolbar
│   │   ├── store/            # Zustand state management
│   │   └── utils/            # Graph utilities
│   └── package.json
├── backend/                  # FastAPI backend
│   ├── app/
│   │   ├── api/              # API routes
│   │   ├── domain/           # Business logic
│   │   └── lp/               # OR-Tools solver
│   └── tests/
└── README.md
```

## API

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/health` | GET | Health check |
| `/v1/solve` | POST | Solve the optimization problem |
