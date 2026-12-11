#!/bin/bash
# Double-click this file to install (first time only) and start the app.
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Download the LTS version from https://nodejs.org"
  echo "then double-click start.command again."
  read -n 1 -s -r -p "Press any key to close."
  exit 1
fi

echo "Node $(node -v) found."
if [ ! -d node_modules ]; then
  echo "Installing packages (first run only)..."
  npm install || { read -n 1 -s -r -p "npm install failed. Press any key to close."; exit 1; }
fi

# Open the home page in your browser once the server has had a moment to start.
(sleep 2; open "http://localhost:3000/") &

echo "Starting server. Keep this window open; press Ctrl+C to stop."
npm start
