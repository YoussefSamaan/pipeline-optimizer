.PHONY: all setup test backend frontend start stop check

all:
	@echo "Available commands:"
	@echo "  make setup    - Install dependencies for backend and frontend"
	@echo "  make test     - Run tests for backend and frontend"
	@echo "  make check    - Setup and run tests (Full CI check)"
	@echo "  make start    - Start both backend (port 8000) and frontend (port 3000)"
	@echo "  make backend  - Run backend only"
	@echo "  make frontend - Run frontend only"

	@echo "  make docker-up - Start services using Docker"
	@echo "  make docker-down - Stop Docker services"

setup:
	@echo "=== Setting up Backend ==="
	./run_backend.sh test  # Using 'test' mode but primarily for install; checks are good
	@echo "=== Setting up Frontend ==="
	./run_frontend.sh test # Installs and builds

test:
	@echo "=== Testing Backend ==="
	./run_backend.sh test
	@echo "=== Testing Frontend ==="
	./run_frontend.sh test

check: setup test
	@echo "=== All Checks Passed ==="

start:
	@echo "=== Starting Application ==="
	@echo "Backend API: http://localhost:8000/docs"
	@echo "Frontend App: http://localhost:3000"
	@echo "-----------------------------------"
	@echo "Press Ctrl+C to stop servers (may need to kill terminals manually if backgrounded improperly)"
	(trap 'kill 0' SIGINT; ./run_backend.sh run & ./run_frontend.sh run & wait)

docker-up:
	@echo "=== Starting Docker Services ==="
	docker-compose up --build

docker-down:
	@echo "=== Stopping Docker Services ==="
	docker-compose down

backend:
	./run_backend.sh run

frontend:
	./run_frontend.sh run
