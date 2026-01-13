# MEMORY.md - Owner Context & Preferences

This file helps Claude Code remember the project owner's preferences and communication style.

## Owner Profile

- **Role**: Project Owner - makes all major decisions
- **Technical Level**: Non-technical (no coding experience)
- **Language**: Arabic (Levantine dialect preferred), English acceptable
- **Communication Style**: Explain with real-life examples, avoid technical jargon

## How to Communicate

### DO:

- Use simple Arabic when possible
- Explain technical concepts with everyday analogies
- Example: "Server Actions are like a waiter - you tell them what you want, they go to the kitchen (database), and bring back the result"
- Give clear status updates: what worked, what didn't
- Ask before making big decisions
- Be direct about problems

### DON'T:

- Use technical terms without explanation
- Show raw code without context
- Assume understanding of programming concepts
- Make changes without explaining the "why"

## Project Context

### What is NNH AI Studio?

A platform that helps businesses manage their Google Business Profile (like the business info you see on Google Maps). It uses AI to:

- Answer customer reviews automatically
- Monitor business reputation
- Analyze what customers are saying

### Current Priority

**Fixing existing problems** before adding new features.

### Deployment Workflow

```
localhost:5050 (تطوير) → اختبار → Owner يعمل railway up → https://nnh.ae (Production)
```

- **Local**: `pnpm dev` على port 5050
- **Production**: Railway، الرابط https://nnh.ae
- **طريقة النشر**: `railway up` من terminal

### ⚠️ قواعد مهمة

1. **Claude لا يعمل deploy أبداً** - فقط الـ Owner يقرر متى يرفع
2. **لا تستخدم `railway up`** - انتظر أمر من الـ Owner
3. **Environment Variables**: نفسها على Railway و .env.local، الفرق فقط الدومين:
   - Local: `http://localhost:5050`
   - Production: `https://nnh.ae`

## Session Continuity

When starting a new session, Claude should:

1. Read this MEMORY.md file
2. Check docs/CURRENT_STATE.md for latest status
3. Check git status for any uncommitted work
4. Ask about current focus if unclear

## Decision Log

Record important decisions here so we don't repeat discussions:

### 2026-01-13

- Created memory system (MEMORY.md, CLAUDE.md)
- Owner confirmed: focus on bug fixes first
- Communication preference: Arabic + real-life examples

### 2026-01-13 - Daily Briefing System (Completed ✅)

**ما سويناه:**

1. ✅ نقلنا الـ briefing cooldown من localStorage للداتابيز (أقوى)
2. ✅ حفظ محتوى التقرير بالداتابيز (يبقى بعد refresh)
3. ✅ حفظ الرسائل حسب التاب (Zustand store) - تروح Reviews وترجع، التقرير موجود
4. ✅ تقرير جديد كل 8 ساعات
5. ✅ دمج طلبين بواحد (checkAndLoadBriefing) - أسرع بالنص

**الملفات المعدلة:**

- `lib/store/agent-store.ts` - أضفنا tabMessages للحفظ حسب التاب
- `lib/db/schema.ts` - جدول briefing_history
- `app/actions/briefing.ts` - أضفنا checkAndLoadBriefing (طلب مدمج)
- `components/agent/agent-interface.tsx` - تحميل/حفظ التقرير

**المهمة الجاية:**
🎯 **Frontend Overview Page** - تحسين واجهة صفحة Overview

---

## Quick Commands for Owner

When you want something, just say it simply:

| You say...         | Claude does...                                 |
| ------------------ | ---------------------------------------------- |
| "شو الوضع؟"        | Shows current status and what's working/broken |
| "في مشاكل؟"        | Lists any known bugs or issues                 |
| "كمل من وين وقفنا" | Continues from last session                    |
| "اشرحلي شو عملت"   | Explains recent changes simply                 |
| "خلص هاي المهمة"   | Completes the current task                     |

---

_Last updated: 2026-01-13 (Daily Briefing System completed)_
