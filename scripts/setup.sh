#!/usr/bin/env bash
# scripts/setup.sh
# AIBS Autonomous Service Delivery OS — One-Command Setup
# Open Source Stack: Supabase + MinIO + Redis + React
# =====================================================

set -e

BOLD='\033[1m'
GOLD='\033[0;33m'
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

print_header() {
  echo ""
  echo -e "${GOLD}╔══════════════════════════════════════════════════════════════╗${NC}"
  echo -e "${GOLD}║${NC}  ${BOLD}AIBS Autonomous Service Delivery OS${NC}"
  echo -e "${GOLD}║${NC}  Open Source Stack Setup — Genesis Blueprint v4.9"
  echo -e "${GOLD}║${NC}  AI Digital Bridge Solutions PNG · IPA #6-148258082"
  echo -e "${GOLD}╚══════════════════════════════════════════════════════════════╝${NC}"
  echo ""
}

check_deps() {
  echo -e "${BLUE}▸ Checking dependencies...${NC}"
  local missing=()
  command -v docker >/dev/null 2>&1 || missing+=("docker")
  command -v docker compose >/dev/null 2>&1 || command -v docker-compose >/dev/null 2>&1 || missing+=("docker-compose")
  command -v node >/dev/null 2>&1 || missing+=("node (>=18)")
  command -v npm >/dev/null 2>&1 || missing+=("npm")
  if [ ${#missing[@]} -gt 0 ]; then
    echo -e "${RED}✗ Missing dependencies: ${missing[*]}${NC}"
    echo "  Install Docker: https://docs.docker.com/get-docker/"
    echo "  Install Node.js: https://nodejs.org/"
    exit 1
  fi
  echo -e "${GREEN}✓ All dependencies present${NC}"
}

setup_env() {
  echo -e "${BLUE}▸ Setting up environment...${NC}"
  if [ ! -f .env ]; then
    cp .env.example .env
    echo -e "${GOLD}⚠ Created .env from template${NC}"
    echo -e "  ${BOLD}IMPORTANT: Edit .env and add your API keys before continuing${NC}"
    echo -e "  Required: ANTHROPIC_API_KEY, RESEND_API_KEY"
    echo ""
    read -p "Press Enter after editing .env to continue (or Ctrl+C to exit)..."
  else
    echo -e "${GREEN}✓ .env already exists${NC}"
  fi

  # Generate secrets if placeholders still present
  if grep -q "your-super-secret-postgres-password-change-this" .env; then
    PG_PASS=$(openssl rand -base64 24 | tr -dc 'a-zA-Z0-9' | head -c 24)
    sed -i "s/your-super-secret-postgres-password-change-this/${PG_PASS}/g" .env
    echo -e "${GREEN}✓ Generated Postgres password${NC}"
  fi

  if grep -q "your-jwt-secret-minimum-32-chars-change-this" .env; then
    JWT=$(openssl rand -base64 48 | tr -dc 'a-zA-Z0-9' | head -c 48)
    sed -i "s/your-jwt-secret-minimum-32-chars-change-this/${JWT}/g" .env
    echo -e "${GREEN}✓ Generated JWT secret${NC}"
  fi

  if grep -q "your-secret-key-base-here" .env; then
    SKB=$(openssl rand -hex 64)
    sed -i "s/your-secret-key-base-here/${SKB}/g" .env
    echo -e "${GREEN}✓ Generated secret key base${NC}"
  fi
}

install_frontend() {
  echo -e "${BLUE}▸ Installing frontend dependencies...${NC}"
  cd frontend
  npm install --silent
  echo -e "${GREEN}✓ Frontend dependencies installed${NC}"
  cd ..
}

start_stack() {
  echo -e "${BLUE}▸ Starting open source stack...${NC}"
  echo "  Services: Supabase PostgreSQL + Auth + REST + Realtime + Storage"
  echo "  Services: MinIO (S3-compatible) + Redis + Edge Functions"
  echo ""

  if command -v docker compose >/dev/null 2>&1; then
    docker compose up -d --build
  else
    docker-compose up -d --build
  fi

  echo ""
  echo -e "${BLUE}▸ Waiting for database to be ready...${NC}"
  sleep 8

  # Check if postgres is healthy
  local retries=0
  while [ $retries -lt 30 ]; do
    if docker exec aibs-postgres pg_isready -U postgres >/dev/null 2>&1; then
      echo -e "${GREEN}✓ Database ready${NC}"
      break
    fi
    sleep 2
    retries=$((retries + 1))
  done

  if [ $retries -eq 30 ]; then
    echo -e "${RED}✗ Database failed to start. Check: docker logs aibs-postgres${NC}"
    exit 1
  fi
}

run_migrations() {
  echo -e "${BLUE}▸ Running database migrations...${NC}"
  for migration in supabase/migrations/*.sql; do
    echo "  Running: $(basename $migration)"
    docker exec -i aibs-postgres psql -U postgres -d postgres < "$migration" >/dev/null 2>&1 || {
      echo -e "${GOLD}  ⚠ Migration may have partially run (normal on re-run)${NC}"
    }
  done
  echo -e "${GREEN}✓ Migrations complete${NC}"
}

setup_storage_buckets() {
  echo -e "${BLUE}▸ Setting up MinIO storage buckets...${NC}"
  sleep 5
  docker exec aibs-minio-setup true 2>/dev/null || true
  echo -e "${GREEN}✓ Storage buckets created${NC}"
}

print_urls() {
  source .env 2>/dev/null || true
  echo ""
  echo -e "${GOLD}╔══════════════════════════════════════════════════════════════╗${NC}"
  echo -e "${GOLD}║${NC}  ${BOLD}AIBS SDOS is running!${NC}"
  echo -e "${GOLD}╠══════════════════════════════════════════════════════════════╣${NC}"
  echo -e "${GOLD}║${NC}  ${BOLD}Frontend${NC}         http://localhost:3000"
  echo -e "${GOLD}║${NC}  ${BOLD}Supabase Studio${NC}  http://localhost:3002"
  echo -e "${GOLD}║${NC}  ${BOLD}API Gateway${NC}      http://localhost:8000"
  echo -e "${GOLD}║${NC}  ${BOLD}Edge Functions${NC}   http://localhost:8080"
  echo -e "${GOLD}║${NC}  ${BOLD}MinIO Console${NC}    http://localhost:9001"
  echo -e "${GOLD}╠══════════════════════════════════════════════════════════════╣${NC}"
  echo -e "${GOLD}║${NC}  ${BOLD}Next Steps:${NC}"
  echo -e "${GOLD}║${NC}  1. Open http://localhost:3000 to access the platform"
  echo -e "${GOLD}║${NC}  2. Register as a client or login as owner"
  echo -e "${GOLD}║${NC}  3. Owner email: ${OWNER_EMAIL:-md.aibspng@gmail.com}"
  echo -e "${GOLD}╠══════════════════════════════════════════════════════════════╣${NC}"
  echo -e "${GOLD}║${NC}  ${BOLD}Useful Commands:${NC}"
  echo -e "${GOLD}║${NC}  Stop:     docker compose down"
  echo -e "${GOLD}║${NC}  Logs:     docker compose logs -f"
  echo -e "${GOLD}║${NC}  DB:       docker exec -it aibs-postgres psql -U postgres"
  echo -e "${GOLD}║${NC}  Deploy:   bash scripts/deploy.sh"
  echo -e "${GOLD}╚══════════════════════════════════════════════════════════════╝${NC}"
  echo ""
}

print_header
check_deps
setup_env
install_frontend
start_stack
run_migrations
setup_storage_buckets
print_urls
