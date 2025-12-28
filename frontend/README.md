# Production Planning Optimizer - Frontend

This is the frontend for the Production Planning Optimizer, built with React, TypeScript, and Vite.

## Getting Started

### Prerequisites
- Node.js (v22 recommended)
- npm

### Installation
```bash
npm install
```

### Running Locally
```bash
npm run dev
```
The app will be available at `http://localhost:3000`.

### Running Tests
To run tests with coverage checks:
```bash
npm run test:coverage
```
Coverage threshold is set to 100%.

### Building for Production
```bash
npm run build
```

### Docker
To build and run with Docker:
```bash
docker build -t frontend .
docker run -p 3000:80 frontend
```
