SHELL := /bin/sh

.PHONY: help build test test-watch test-coverage test-e2e install clean typecheck lint

help:
	@echo "Available targets:"
	@echo "  make install         # Install dependencies"
	@echo "  make build           # Build TypeScript to dist/"
	@echo "  make test            # Run unit tests"
	@echo "  make test-watch      # Run tests in watch mode"
	@echo "  make test-coverage   # Run tests with coverage report"
	@echo "  make test-e2e        # Run E2E tests"
	@echo "  make typecheck       # Type check without building"
	@echo "  make clean           # Remove build artifacts"
	@echo "  make dev             # Start dev server"

install:
	@echo "📦 Installing dependencies..."
	@npm install

build:
	@echo "🔨 Building TypeScript..."
	@npm run build
	@echo "✅ Build complete"

test:
	@echo "🧪 Running unit tests..."
	@npm test

test-watch:
	@echo "🧪 Running tests in watch mode..."
	@npm run test:watch

test-coverage:
	@echo "🧪 Running tests with coverage..."
	@npm run test:coverage
	@echo ""
	@echo "📊 Coverage report generated in coverage/"

test-e2e:
	@echo "🧪 Running E2E tests..."
	@npm run test:e2e

typecheck:
	@echo "🔍 Type checking..."
	@npm run typecheck

clean:
	@echo "🧹 Cleaning build artifacts..."
	@rm -rf dist/
	@rm -rf coverage/
	@rm -rf node_modules/.vite
	@echo "✅ Clean complete"

dev:
	@echo "🚀 Starting dev server..."
	@npm run dev || true

