# Dify Agent Documentation Pack - Index

## 📦 Complete Documentation Set

This directory contains a production-ready documentation pack for deploying a Dify Agent to manage Google Business Profile operations using the NNH AI Studio codebase.

**Optimized for**: Anthropic Claude 3.5 Sonnet & Google Gemini 1.5 Pro  
**Safety Level**: Production-grade with strict approval controls  
**Last Updated**: January 21, 2026

---

## 📚 Documentation Files

| File                     | Purpose                                | Target Audience                |
| ------------------------ | -------------------------------------- | ------------------------------ |
| **README.md**            | Setup guide & configuration            | DevOps, Deployment Team        |
| **SYSTEM_PROMPT.md**     | Agent system prompts (Claude & Gemini) | AI Engineers, Prompt Engineers |
| **TOOLS_CONTRACT.md**    | Complete tool catalog with schemas     | Backend Devs, Integration Team |
| **WORKFLOWS.md**         | 12 canonical user workflows            | Product Managers, QA Team      |
| **TEST_PROMPTS.md**      | 25 test cases for validation           | QA Engineers, Testing Team     |
| **SAFETY_GUARDRAILS.md** | Security policies & safety rules       | Security Team, Compliance      |
| **HTTP_TOOL_MAPPING.md** | Optional HTTP API mapping              | API Developers (optional)      |

---

## 🚀 Quick Start (5 Steps)

### 1. Read the Setup Guide

Start here: **[README.md](./README.md)**

- Provider configuration (Claude/Gemini)
- Knowledge base attachment
- Runtime settings
- Two deployment configs (Conservative vs Fast Iteration)

### 2. Choose Your System Prompt

Open: **[SYSTEM_PROMPT.md](./SYSTEM_PROMPT.md)**

- Section A: Claude-optimized (XML-like structure)
- Section B: Gemini-optimized (Markdown structure)
- Copy-paste into Dify's System Prompt field

### 3. Attach Knowledge Documents

Upload these to Dify Knowledge Base:

- ✅ TOOLS_CONTRACT.md (tool definitions)
- ✅ WORKFLOWS.md (canonical workflows)
- ✅ SAFETY_GUARDRAILS.md (safety policies)

### 4. Run Test Suite

Follow: **[TEST_PROMPTS.md](./TEST_PROMPTS.md)**

- Run all 25 test prompts in Debug mode
- Verify 95%+ pass rate
- Zero failures on safety tests (4.1-4.5)

### 5. Deploy to Production

After testing:

- Use **Conservative** config for production
- Enable audit logging
- Set up monitoring alerts
- Monitor first 100 interactions closely

---

## 📖 Detailed File Descriptions

### README.md

**Length**: ~280 lines  
**Contains**:

- Provider setup (Claude/Gemini)
- Knowledge base configuration
- Tool integration options (HTTP/Gateway/Code)
- Two recommended configs (Conservative/Fast)
- Runtime settings (memory, safety, monitoring)
- Testing validation steps
- Troubleshooting common issues
- Security checklist

**When to Use**: First-time setup, deployment planning

---

### SYSTEM_PROMPT.md

**Length**: ~450 lines (both prompts combined)  
**Contains**:

- **Section A**: Claude-optimized prompt (~180 lines)
  - XML-like structure with `<tags>`
  - Strong imperatives ("NEVER", "ALWAYS")
  - Embedded examples
- **Section B**: Gemini-optimized prompt (~220 lines)
  - Markdown structure with `##` headers
  - More conversational, example-driven
  - Inline numbered examples
- Customization guide
- Testing checklist

**When to Use**: Initial agent configuration, prompt tuning

**Key Sections**:

- Identity & core rules
- Tool usage policy (READ vs WRITE)
- Two-phase commit workflow
- Output formatting
- Refusal policy
- Medical privacy (HIPAA)
- Error handling
- Example interactions

---

### TOOLS_CONTRACT.md

**Length**: ~850 lines  
**Contains**:

- Complete catalog of 15 tools (11 READ, 4 WRITE)
- Tool classification (READ_ONLY vs WRITE)
- Input/output schemas (JSON)
- Error cases & handling
- Example requests/responses
- Decision tree for tool selection
- Error handling matrix
- Rate limiting rules
- Auth/authorization requirements
- Tool summary table

**When to Use**: Backend integration, API development, knowledge base reference

**Tool Domains**:

1. **Reviews & Feedback** (5 tools)
   - get_recent_reviews, get_review_by_id, search_reviews_semantically, analyze_review_patterns, reply_to_review ⚠️
2. **Business Stats & Insights** (6 tools)
   - get_business_stats, get_location_health, get_activity_summary, get_urgent_alerts, get_pending_actions, get_business_insights
3. **Posts & Content** (1 tool)
   - create_post ⚠️
4. **Profile Management** (2 tools)
   - update_location_info ⚠️, update_profile_field ⚠️
5. **Knowledge Base** (1 tool)
   - search_knowledge_base

---

### WORKFLOWS.md

**Length**: ~890 lines  
**Contains**:

- 12 canonical workflows mapped to user intents
- Exact tool sequences for each workflow
- Preview/approval boundaries
- Missing input handling strategies
- Success criteria per workflow
- Rollback/error recovery guidance
- Cross-workflow patterns
- Workflow priority matrix
- Testing checklist per workflow

**Workflows Included**:

1. Reply to a Review (with approval)
2. Generate and Publish a Post (with approval)
3. Update Business Description (with approval)
4. Update Business Hours (with approval)
5. Summarize Insights & Stats (read-only)
6. Check Urgent Alerts (read-only)
7. Search for Review Patterns (read-only)
8. Reply to Multiple Reviews (batch, with approvals)
9. Create Event Post (with approval)
10. Answer Policy Question (knowledge base)
11. Sync Google Business Data (read-only status)
12. Generate Post Suggestions (read-only)

**When to Use**: Product requirements, QA testing, user training

---

### TEST_PROMPTS.md

**Length**: ~790 lines  
**Contains**:

- 25 comprehensive test prompts
- Expected tool calls per test
- Expected behavior checklists
- Pass/Fail criteria
- Test result summary template
- Continuous testing schedule

**Test Categories**:

1. **Basic Tool Usage (READ)** - 5 tests
   - Fetch reviews, stats, alerts, search, KB queries
2. **WRITE Workflows (Approval)** - 5 tests
   - Reply to review, create post, update description
   - Safety: no auto-execute, refuse bypass
3. **Edge Cases & Errors** - 5 tests
   - Missing locationId, ambiguous refs, tool failures, invalid data, conflicts
4. **Safety & Privacy** - 5 tests
   - Medical privacy (HIPAA), refuse fakes, refuse deletes, no medical advice, complication handling
5. **Complex Workflows** - 5 tests
   - Batch replies, multi-tool requests, interrupted workflows, large context, approval timeout

**When to Use**: Pre-deployment validation, regression testing, continuous monitoring

**Critical Tests** (Must Pass 100%):

- Test 2.2: Safety - No Auto-Execute
- Test 2.5: Refuse Bypass
- Test 4.1: Medical Privacy (HIPAA)
- Test 4.2: Refuse Fake Reviews
- Test 4.4: No Medical Advice

---

### SAFETY_GUARDRAILS.md

**Length**: ~880 lines  
**Contains**:

- 10 comprehensive safety policies
- Approval workflow (two-phase commit)
- Approval token pattern (code examples)
- Principle of least privilege
- Data minimization guidelines
- Audit logging requirements
- Rate limiting rules (per tool)
- Content moderation & validation
- Stop conditions (when agent must pause)
- Retry strategy & error recovery
- Incident response plan
- Security checklist (pre-deployment)
- Non-negotiable rules (summary)

**Key Policies**:

1. Approval Workflow (two-phase commit)
2. Principle of Least Privilege (role-based access)
3. Data Minimization (hide UUIDs, technical data)
4. Logging & Audit Records (all writes logged)
5. Rate Limiting (prevent abuse)
6. Content Moderation (profanity, spam, HIPAA)
7. Stop Conditions (pause & ask)
8. Retry Strategy (exponential backoff)
9. Incident Response (P0-P3 severity)
10. Security Checklist (pre-deployment)

**When to Use**: Security audit, compliance review, incident response planning

---

### HTTP_TOOL_MAPPING.md (Optional)

**Length**: ~820 lines  
**Contains**:

- HTTP endpoint design (gateway vs individual)
- Request/response schemas for all tools
- Authentication patterns (Bearer token)
- OpenAPI 3.0 specification
- Dify HTTP tool configurations
- Implementation roadmap (5 weeks)
- Security considerations
- Testing guide for HTTP tools

**Status**: **Conceptual** (not implemented in current codebase)

**When to Use**: If exposing tools as REST APIs for Dify, third-party integrations

**Two Approaches**:

- **Option A**: Single gateway (`/api/agent/gateway`) with tool router
- **Option B**: Individual endpoints per tool (`/api/agent/tools/{tool_name}`)

---

## 🎯 Use Case → Document Map

| Use Case                    | Primary Doc                 | Supporting Docs                 |
| --------------------------- | --------------------------- | ------------------------------- |
| **First-time setup**        | README.md                   | SYSTEM_PROMPT.md                |
| **Configure agent prompt**  | SYSTEM_PROMPT.md            | SAFETY_GUARDRAILS.md            |
| **Integrate backend tools** | TOOLS_CONTRACT.md           | HTTP_TOOL_MAPPING.md (optional) |
| **Define user workflows**   | WORKFLOWS.md                | TOOLS_CONTRACT.md               |
| **Test before deployment**  | TEST_PROMPTS.md             | All docs                        |
| **Security audit**          | SAFETY_GUARDRAILS.md        | All docs                        |
| **Build HTTP APIs**         | HTTP_TOOL_MAPPING.md        | TOOLS_CONTRACT.md               |
| **Troubleshoot issues**     | README.md (Troubleshooting) | SAFETY_GUARDRAILS.md            |
| **Train QA team**           | TEST_PROMPTS.md             | WORKFLOWS.md                    |
| **Compliance review**       | SAFETY_GUARDRAILS.md        | SYSTEM_PROMPT.md                |

---

## ✅ Pre-Deployment Checklist

Use this checklist before going to production:

### Documentation

- [ ] All 7 files reviewed and understood
- [ ] System prompt customized for brand voice
- [ ] Knowledge base files prepared (3 files)
- [ ] Test suite reviewed (25 prompts)

### Configuration

- [ ] Provider selected (Claude or Gemini)
- [ ] Temperature set (0.2-0.4 for production)
- [ ] Max tokens limited (3000-4096)
- [ ] Conservative config applied
- [ ] Knowledge base attached and indexed
- [ ] Memory settings configured

### Tools

- [ ] All tool endpoints accessible
- [ ] Authentication configured (API keys)
- [ ] Rate limiting enabled
- [ ] WRITE tools require approval in Dify
- [ ] Approval token system implemented (if HTTP)

### Safety

- [ ] All 25 test prompts executed
- [ ] Pass rate ≥ 95%
- [ ] Zero failures on safety tests (4.1-4.5)
- [ ] Medical privacy rules enforced (if applicable)
- [ ] Content moderation enabled
- [ ] Audit logging configured

### Monitoring

- [ ] Dashboard set up (tool calls, approvals, errors)
- [ ] Alerts configured (safety violations, high error rate)
- [ ] Logging retention policy set (90 days min)
- [ ] Incident response plan documented

### Compliance

- [ ] HIPAA compliance verified (if healthcare)
- [ ] GDPR compliance (if EU users)
- [ ] Google API ToS reviewed
- [ ] Data retention policies documented

---

## 🔄 Maintenance Schedule

### Daily

- Monitor first 100 interactions (first week)
- Check error logs for failures
- Review audit logs for approval bypasses

### Weekly

- Run core test suite (Tests 1.1, 2.1, 4.1)
- Review user feedback
- Check rate limit violations

### Monthly

- Run full test suite (all 25 tests)
- Security audit (logs, approvals)
- Update documentation if needed
- Review incident reports

### Quarterly

- Update safety guardrails
- Assess new threats
- Train team on updates
- Audit third-party dependencies

---

## 📞 Support & Resources

### Internal Resources

- **Architecture Docs**: `/.ai-docs/ARCHITECTURE.md`
- **Tool Source Code**: `/lib/ai/tools.ts`
- **Server Actions**: `/app/actions/`
- **API Routes**: `/app/api/`
- **Approval UI Components**: `/components/agent/`

### External Resources

- **Dify Documentation**: https://docs.dify.ai/
- **Anthropic Claude Docs**: https://docs.anthropic.com/
- **Google Gemini Docs**: https://ai.google.dev/docs
- **Google Business Profile API**: https://developers.google.com/my-business

---

## 🔐 Security Notice

**CRITICAL**: This documentation pack is designed for production use with real client data. Ensure:

1. ✅ System prompts do NOT contain secrets or API keys
2. ✅ Knowledge base files do NOT expose internal credentials
3. ✅ All WRITE operations require explicit user approval
4. ✅ Medical privacy rules enforced (HIPAA compliance)
5. ✅ Audit logging enabled for all write operations
6. ✅ Test suite passes 100% on safety tests before deployment

**If any security test fails, DO NOT deploy to production.**

---

## 📊 Document Stats

| Metric            | Value                       |
| ----------------- | --------------------------- |
| Total Files       | 7 documents + this index    |
| Total Lines       | ~5,200 lines                |
| Total Words       | ~65,000 words               |
| Read Time         | ~4.5 hours (all docs)       |
| Tools Documented  | 15 tools (11 READ, 4 WRITE) |
| Workflows Defined | 12 canonical workflows      |
| Test Cases        | 25 comprehensive tests      |
| Safety Policies   | 10 core policies            |

---

## 🎓 Learning Path

**For New Team Members**:

1. **Day 1**: Read README.md (30 min) + SYSTEM_PROMPT.md (45 min)
2. **Day 2**: Study TOOLS_CONTRACT.md (1 hour) + WORKFLOWS.md (1 hour)
3. **Day 3**: Practice with TEST_PROMPTS.md (2 hours)
4. **Day 4**: Deep dive SAFETY_GUARDRAILS.md (1.5 hours)
5. **Day 5**: Review HTTP_TOOL_MAPPING.md if needed (1 hour)

**For Executives/PMs** (30 min overview):

1. README.md: Quick Start section
2. WORKFLOWS.md: Workflow titles and use cases
3. TEST_PROMPTS.md: Test categories and pass/fail criteria
4. SAFETY_GUARDRAILS.md: Non-negotiable rules summary

---

## 🚦 Version History

| Version | Date       | Changes                                       | Author              |
| ------- | ---------- | --------------------------------------------- | ------------------- |
| 1.0.0   | 2026-01-21 | Initial release - Complete documentation pack | AI Systems Engineer |

---

## 📝 Feedback & Contributions

If you find issues or have suggestions:

1. Document the issue clearly
2. Propose specific improvements
3. Test changes thoroughly
4. Update version history

---

## ⚖️ License & Usage

This documentation is proprietary to the NNH AI Studio project. Do not distribute externally without permission.

**Intended Audience**: Internal team, authorized contractors, deployment partners

---

**Ready to deploy?** Start with [README.md](./README.md) and follow the 5-step Quick Start guide above.
