import { execSync } from 'node:child_process'
import fs from 'node:fs'
import Anthropic from '@anthropic-ai/sdk'

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

const MAX_ITERATIONS = 5
const MODEL = 'claude-3-5-sonnet-20240620'

function runChecks() {
  try {
    execSync('pnpm ai:check', { stdio: 'pipe' })
    return { ok: true }
  } catch (e) {
    return {
      ok: false,
      output: e.stdout.toString(),
    }
  }
}

async function askClaude(errors) {
  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 4096,
    temperature: 0,
    system: `
You are an autonomous code-fixing agent.

STRICT RULES:
- Do NOT disable ESLint rules
- Do NOT add eslint-disable comments
- Do NOT change configuration files
- Fix ONLY the code that causes the errors
- Return ONLY a unified diff (git patch)
- No explanations, no markdown
    `.trim(),
    messages: [
      {
        role: 'user',
        content: `
ESLint / TypeScript checks failed.

Here is the full output:

${errors}

Return ONLY a git-style unified diff patch.
        `.trim(),
      },
    ],
  })

  return response.content[0].text
}

function applyPatch(patch) {
  fs.writeFileSync('.ai-fix.patch', patch)
  execSync('git apply .ai-fix.patch')
  fs.unlinkSync('.ai-fix.patch')
}

async function main() {
  for (let i = 1; i <= MAX_ITERATIONS; i++) {
    console.log(`\n🔁 AI Auto-loop iteration ${i}\n`)

    const result = runChecks()

    if (result.ok) {
      console.log('✅ All checks passed. Code is clean.')
      process.exit(0)
    }

    console.log('❌ Errors detected. Asking Claude to fix...\n')

    const patch = await askClaude(result.output)

    if (!patch || !patch.includes('diff')) {
      console.error('❌ Claude did not return a valid patch.')
      process.exit(1)
    }

    applyPatch(patch)
  }

  console.error('❌ Max iterations reached. Manual review required.')
  process.exit(1)
}

main()