# 📦 Missing Packages Installation

## CRITICAL: Install these packages before starting!

```bash
cd "/Users/nabel/Library/Mobile Documents/com~apple~CloudDocs/NNH/nnh-ai-studio"

# Core validation & utilities
pnpm add zod
pnpm add clsx tailwind-merge
pnpm add date-fns
pnpm add class-variance-authority

# AI & LangChain
pnpm add openai
pnpm add langchain
pnpm add @langchain/openai
pnpm add @langchain/community

# Background jobs
pnpm add inngest

# State management
pnpm add zustand

# Forms & validation
pnpm add react-hook-form
pnpm add @hookform/resolvers

# UI components (shadcn/ui dependencies)
pnpm add @radix-ui/react-dialog
pnpm add @radix-ui/react-dropdown-menu
pnpm add @radix-ui/react-label
pnpm add @radix-ui/react-select
pnpm add @radix-ui/react-separator
pnpm add @radix-ui/react-slot
pnpm add @radix-ui/react-toast
pnpm add @radix-ui/react-avatar
pnpm add @radix-ui/react-popover
pnpm add @radix-ui/react-tabs
pnpm add lucide-react

# Development
pnpm add -D dotenv
```

## One-liner (copy this):

```bash
cd "/Users/nabel/Library/Mobile Documents/com~apple~CloudDocs/NNH/nnh-ai-studio" && pnpm add zod clsx tailwind-merge date-fns class-variance-authority openai langchain @langchain/openai @langchain/community inngest zustand react-hook-form @hookform/resolvers @radix-ui/react-dialog @radix-ui/react-dropdown-menu @radix-ui/react-label @radix-ui/react-select @radix-ui/react-separator @radix-ui/react-slot @radix-ui/react-toast @radix-ui/react-avatar @radix-ui/react-popover @radix-ui/react-tabs lucide-react && pnpm add -D dotenv
```

## Verification:

After installation, check package.json has these:

```json
{
  "dependencies": {
    "@langchain/community": "latest",
    "@langchain/openai": "latest",
    "@radix-ui/react-avatar": "latest",
    "@radix-ui/react-dialog": "latest",
    "@radix-ui/react-dropdown-menu": "latest",
    "@radix-ui/react-label": "latest",
    "@radix-ui/react-popover": "latest",
    "@radix-ui/react-select": "latest",
    "@radix-ui/react-separator": "latest",
    "@radix-ui/react-slot": "latest",
    "@radix-ui/react-tabs": "latest",
    "@radix-ui/react-toast": "latest",
    "@hookform/resolvers": "latest",
    "@supabase/ssr": "^0.8.0",
    "@supabase/supabase-js": "^2.89.0",
    "class-variance-authority": "latest",
    "clsx": "latest",
    "date-fns": "latest",
    "drizzle-orm": "^0.45.1",
    "inngest": "latest",
    "langchain": "latest",
    "lucide-react": "latest",
    "next": "16.1.0",
    "openai": "latest",
    "postgres": "^3.4.7",
    "react": "19.2.3",
    "react-dom": "19.2.3",
    "react-hook-form": "latest",
    "tailwind-merge": "latest",
    "zod": "latest",
    "zustand": "latest"
  }
}
```

✅ All packages installed!
