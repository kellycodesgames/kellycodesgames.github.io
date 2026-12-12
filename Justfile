# All prototypes share one website and one development process.
default:
    @just --list

# Install the whole workspace from the single root lockfile.
install:
    npm ci

# Serve the catalog and every game at http://127.0.0.1:5173.
dev:
    npm run dev

# Run all tests, including unfinished prototypes (failures remain visible).
test:
    npm test

# Run just the catalog/registry tests.
test-catalog:
    npm run test:catalog

# Build all catalog entries into a single dist directory.
build:
    npm run build

# Serve the complete production build at http://127.0.0.1:4173.
preview:
    npm run preview

# Verify catalog navigation and game access in a visible browser.
# Requires a running dev/preview server and agent-browser on PATH.
browser-check:
    npm run browser-check
