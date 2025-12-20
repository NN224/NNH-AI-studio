# NNH AI Studio

> AI-powered Google My Business management platform

## 🚀 About

NNH AI Studio is a modern SaaS platform that leverages artificial intelligence to help businesses manage their Google My Business presence efficiently. Built with cutting-edge technologies to provide a seamless experience for business owners and marketers.

## 🛠 Tech Stack

- **Framework**: [Next.js 15](https://nextjs.org/) - React framework with App Router
- **Language**: [TypeScript](https://www.typescriptlang.org/) - Type-safe JavaScript
- **Database**: [Supabase](https://supabase.com/) - PostgreSQL backend with real-time features
- **ORM**: [Drizzle ORM](https://orm.drizzle.team/) - Type-safe SQL toolkit
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) - Utility-first CSS framework
- **UI Components**: [shadcn/ui](https://ui.shadcn.com/) - Beautiful and accessible components
- **Authentication**: NextAuth.js - Secure authentication solution
- **Background Jobs**: [Inngest](https://inngest.com/) - Reliable function orchestration
- **AI**: OpenAI API - GPT integration for AI features

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher)
- **pnpm** (recommended package manager)
- **Git** for version control

## 🛠 Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/nnh-ai-studio.git
   cd nnh-ai-studio
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your configuration
   ```

4. **Set up the database**
   ```bash
   # Run database migrations
   pnpm db:push
   ```

5. **Start the development server**
   ```bash
   pnpm dev
   ```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## ⚙️ Environment Variables

Create a `.env.local` file in the root directory and add the following variables:

```env
# Database - Get from Supabase dashboard
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# Authentication - Create in Google Cloud Console
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
NEXTAUTH_SECRET=your-nextauth-secret
NEXTAUTH_URL=http://localhost:3000

# APIs - Get from respective providers
OPENAI_API_KEY=sk-your-openai-api-key
OPENAI_ORG_ID=org-your-org-id

# Background Jobs - Get from Inngest dashboard
INNGEST_EVENT_KEY=your-inngest-event-key
INNGEST_SIGNING_KEY=your-inngest-signing-key

# Application
NEXT_PUBLIC_APP_URL=http://localhost:3000
NODE_ENV=development
```

## 🚀 Development Commands

```bash
# Start development server
pnpm dev

# Build for production
pnpm build

# Start production server
pnpm start

# Run linting
pnpm lint

# Fix linting issues
pnpm lint:fix

# Format code with Prettier
pnpm format

# Check formatting
pnpm format:check

# Type checking
pnpm type-check

# Watch for type errors
pnpm type-check:watch

# Clean build artifacts
pnpm clean
```

## 📁 Project Structure

```
nnh-ai-studio/
├── app/                 # Next.js App Router pages
├── components/          # Reusable React components
│   ├── ui/             # Base UI components
│   ├── layouts/        # Page layout wrappers
│   └── features/       # Feature-specific components
├── lib/                # Core utilities and business logic
│   ├── db/             # Database client and queries
│   ├── contracts/      # API contracts with Zod schemas
│   ├── stores/         # Zustand state management
│   ├── hooks/          # Custom React hooks
│   └── utils/          # General utility functions
├── types/              # TypeScript type definitions
├── public/             # Static assets
└── .env.example        # Environment variables template
```

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

Please ensure:
- Code follows the project's linting rules
- All tests pass
- Documentation is updated if needed
- Commit messages are clear and concise

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/) for the amazing framework
- [Supabase](https://supabase.com/) for the backend-as-a-service platform
- [Tailwind CSS](https://tailwindcss.com/) for the utility-first CSS framework
- [shadcn/ui](https://ui.shadcn.com/) for the beautiful UI components
- [Vercel](https://vercel.com/) for hosting and deployment

---

Built with ❤️ by the NNH Team
