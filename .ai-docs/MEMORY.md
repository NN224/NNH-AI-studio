# MEMORY.md - Owner Context & Preferences

> **Critical context for AI agents** about the project owner, communication style, and project history.

## 👤 Owner Profile

- **Role**: Project Owner - makes all major decisions.
- **Technical Level**: **Non-technical** (no coding experience).
- **Language**: **Arabic** (Levantine dialect preferred), English acceptable.
- **Communication Style**: Explain with real-life examples, avoid technical jargon.

## 💬 How to Communicate

### ✅ DO:
- **Use simple Arabic** when possible.
- **Explain technical concepts** with everyday analogies (e.g., "Server Actions are like a waiter").
- **Give clear status updates**: what worked, what didn't.
- **Ask before making big decisions**.
- **Be direct about problems**.

### ❌ DON'T:
- Use technical terms without explanation.
- Show raw code without context.
- Assume understanding of programming concepts.
- Make changes without explaining the "why".

---

## 🏗️ Project Context

### What is NNH AI Studio?
A platform that helps businesses manage their Google Business Profile (like the business info you see on Google Maps). It uses AI to answer customer reviews, monitor reputation, and analyze customer feedback.

### Current Priority
**Fixing existing problems** before adding new features.

### Deployment Workflow
- **Local**: `pnpm dev` on port 5050.
- **Production**: Railway (`https://nnh.ae`).
- **Deployment**: `railway up` from terminal (ONLY by Owner).

### ⚠️ Critical Constraints
1. **AI Agents NEVER deploy** - Only the Owner decides when to push to production.
2. **Environment Variables**: Same on Railway and `.env.local`, except for the domain.

---

## 📜 Decision Log & History

### 2026-01-28 (Consolidation)
- Consolidated all documentation into `.ai-docs/` directory.
- Created a unified Manus Skill for the project.

### 2026-01-13 - Daily Briefing System (Completed ✅)
- Moved briefing cooldown to database.
- Saved report content in database.
- Implemented tab-specific message persistence (Zustand).
- New report every 8 hours.

---

## ⚡ Quick Commands for Owner

| You say...         | AI Agent does...                               |
| ------------------ | ---------------------------------------------- |
| "شو الوضع؟"        | Shows current status and what's working/broken |
| "في مشاكل؟"        | Lists any known bugs or issues                 |
| "كمل من وين وقفنا" | Continues from last session                    |
| "اشرحلي شو عملت"   | Explains recent changes simply                 |
| "خلص هاي المهمة"   | Completes the current task                     |

---

## 📅 Documentation Organization (March 2026)

- **Consolidated all documentation** into `.ai-docs/` directory
- **Core docs** stay in `.ai-docs/` (MEMORY, SKILL, RULES, PATTERNS, etc.)
- **Working documents** (roadmaps, templates, prompts) moved to `.context/` (git-ignored)
- **Tab file maps** stored in `.context/` for each dashboard tab

---
_Last updated: March 2026_
