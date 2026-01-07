#!/bin/bash
# ╔══════════════════════════════════════════════════════════════════════════╗
# ║   🐺 Setup Husky Pre-commit Hooks                                       ║
# ║                                                                          ║
# ║   Run: chmod +x scripts/setup-husky.sh && ./scripts/setup-husky.sh     ║
# ╚══════════════════════════════════════════════════════════════════════════╝

set -e

echo "🐺 Setting up Husky pre-commit hooks..."

# Install husky and lint-staged
pnpm add -D husky lint-staged

# Initialize husky
pnpm exec husky init

# Create pre-commit hook
cat > .husky/pre-commit << 'EOF'
#!/bin/sh
. "$(dirname "$0")/_/husky.sh"

echo "🔍 Running pre-commit checks..."

# Run lint-staged (only checks staged files - FAST!)
pnpm exec lint-staged

# Type check
echo "🔷 Type checking..."
pnpm tsc --noEmit

echo "✅ Pre-commit checks passed!"
EOF

chmod +x .husky/pre-commit

# Create pre-push hook (runs tests before push)
cat > .husky/pre-push << 'EOF'
#!/bin/sh
. "$(dirname "$0")/_/husky.sh"

echo "🧪 Running tests before push..."

# Run tests
pnpm test --passWithNoTests

echo "✅ Pre-push checks passed!"
EOF

chmod +x .husky/pre-push

echo "✅ Husky setup complete!"
echo ""
echo "📝 Next steps:"
echo "   1. Add lint-staged config to package.json (already added)"
echo "   2. Try making a commit to test it!"
