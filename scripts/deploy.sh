#!/usr/bin/env bash
# scripts/deploy.sh
# AIBS SDOS — Production Deployment to Hetzner VPS via Coolify
# Or direct Docker deployment to any Linux VPS

set -e

BOLD='\033[1m'
GOLD='\033[0;33m'
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${GOLD}${BOLD}AIBS SDOS — Production Deployment${NC}"
echo -e "Genesis Blueprint v4.9 · Sovereign Mandate Edition"
echo ""

DEPLOY_TARGET=${1:-"direct"}

# ── BUILD FRONTEND ────────────────────────────────────────────────────────
echo -e "${BLUE}▸ Building React frontend...${NC}"
cd frontend
npm run build
echo -e "${GREEN}✓ Frontend built${NC}"
cd ..

# ── OPTION A: DIRECT VPS DEPLOYMENT ───────────────────────────────────────
if [ "$DEPLOY_TARGET" = "direct" ]; then
  echo -e "${BLUE}▸ Deploying to VPS...${NC}"

  VPS_HOST=${VPS_HOST:-"your-vps-ip"}
  VPS_USER=${VPS_USER:-"root"}
  VPS_PORT=${VPS_PORT:-"22"}
  DEPLOY_DIR=${DEPLOY_DIR:-"/opt/aibs-sdos"}

  echo "  Target: ${VPS_USER}@${VPS_HOST}:${DEPLOY_DIR}"

  # Sync files to VPS
  rsync -avz --exclude='.git' --exclude='node_modules' --exclude='frontend/node_modules' \
    --exclude='.env' --exclude='frontend/dist' \
    -e "ssh -p ${VPS_PORT}" \
    . "${VPS_USER}@${VPS_HOST}:${DEPLOY_DIR}/"

  # Run on VPS
  ssh -p "${VPS_PORT}" "${VPS_USER}@${VPS_HOST}" << 'REMOTE'
    set -e
    cd /opt/aibs-sdos
    docker compose pull
    docker compose up -d --build
    echo "✓ Deployed successfully"
REMOTE

  echo -e "${GREEN}✓ Deployed to VPS${NC}"
fi

# ── OPTION B: COOLIFY DEPLOYMENT ──────────────────────────────────────────
if [ "$DEPLOY_TARGET" = "coolify" ]; then
  echo -e "${BLUE}▸ Deploying via Coolify...${NC}"
  echo "  Push to GitHub → Coolify auto-deploys"
  echo ""
  echo "  Coolify Setup:"
  echo "  1. Install Coolify: curl -fsSL https://cdn.coollabs.io/coolify/install.sh | bash"
  echo "  2. Add GitHub repo as source"
  echo "  3. Set Docker Compose as build method"
  echo "  4. Configure environment variables"
  echo "  5. Enable auto-deploy on push to main"
  echo ""
  git add -A
  git commit -m "Deploy AIBS SDOS v1.0 — $(date +%Y-%m-%d)"
  git push origin main
  echo -e "${GREEN}✓ Pushed to GitHub — Coolify will deploy automatically${NC}"
fi

echo ""
echo -e "${GOLD}Production URLs (update DNS to point to your VPS):${NC}"
echo "  Platform:  https://sdos.aibspng.com"
echo "  API:       https://api.aibspng.com"
echo "  Studio:    https://studio.aibspng.com (internal only)"
echo ""
