#!/bin/bash
# @raycast.title Start Dev + Inngest (Terminal)
# @raycast.description Start dev server and show logs in Terminal
# @raycast.author Nabel
# @raycast.icon 🖥️

PROJECT_DIR="/Users/nabel/Projects/nnh-ai-studio"

osascript <<EOF
tell application "Terminal"
  activate

  -- Tab 1: Next.js dev
  do script "cd $PROJECT_DIR && npm run dev"

  delay 3

  -- New tab
  tell application "System Events" to keystroke "t" using command down

  -- Tab 2: Inngest dev
  do script "cd $PROJECT_DIR && npx inngest-cli@latest dev -u http://localhost:5050/api/inngest"
end tell
EOF