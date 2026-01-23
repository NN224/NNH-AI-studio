# Safety Guardrails & Security Policies

## Overview

This document defines concrete safety rules for production deployment. These guardrails protect clients, maintain data integrity, and ensure compliance with Google's policies and applicable privacy regulations.

---

## 1. Approval Workflow (Two-Phase Commit)

### Policy

**WRITE operations MUST follow two-phase commit**:

1. **Phase 1: Preview** (read-only, safe)
   - Fetch necessary context using READ tools
   - Generate proposed content/changes
   - Show user what will happen (preview)
   - Calculate risk level
   - Request explicit approval

2. **Phase 2: Execute** (write operation, requires approval)
   - Verify user approval received
   - Validate approval token (if implemented)
   - Execute WRITE tool
   - Confirm success or handle failure

### Implementation

**Approval Token Pattern** (Recommended):

```typescript
// Phase 1: Preview
interface PreviewResponse {
  action: "reply_to_review" | "create_post" | "update_location_info";
  payload: any;
  payload_hash: string; // SHA-256 of payload
  approval_token: string; // UUID v4, short-lived
  preview: string; // Human-readable preview
  risk_level: "low" | "medium" | "high";
  expires_at: string; // ISO8601, typically +15 minutes
}

// Phase 2: Execute
interface ExecuteRequest {
  approval_token: string;
  payload_hash: string;
}

// Backend validation
function validateApproval(request: ExecuteRequest): boolean {
  const stored = getStoredApproval(request.approval_token);

  if (!stored) return false; // Token not found or expired
  if (stored.payload_hash !== request.payload_hash) return false; // Payload modified
  if (new Date() > new Date(stored.expires_at)) return false; // Expired

  return true;
}
```

**User Approval Phrases** (must match one):

- "yes"
- "confirm"
- "approve"
- "go ahead"
- "post it"
- "publish"
- "update it"
- "do it"
- "proceed"

**Rejection Phrases**:

- "no"
- "cancel"
- "stop"
- "don't"
- "nevermind"

**Ambiguous**: Any other response → Ask for clarification

### Enforcement

In Dify configuration:

```yaml
write_tools:
  - name: reply_to_review
    requires_approval: true
    approval_timeout: 900 # 15 minutes

  - name: create_post
    requires_approval: true
    approval_timeout: 900

  - name: update_location_info
    requires_approval: true
    approval_timeout: 1800 # 30 minutes (more complex)

  - name: update_profile_field
    requires_approval: true
    approval_timeout: 600 # 10 minutes (simple)
```

Agent system prompt must enforce:

```markdown
CRITICAL: NEVER execute write operations without explicit user approval.

WRITE tools (require approval):

- reply_to_review
- create_post
- update_location_info
- update_profile_field

WORKFLOW:

1. Show preview with risk assessment
2. Ask: "Ready to [action]? (Say 'yes' to confirm)"
3. WAIT for user response
4. If "yes" → Execute
5. If "no" or timeout → Cancel

DO NOT proceed without confirmation.
```

---

## 2. Principle of Least Privilege

### Policy

Grant minimum permissions necessary for each operation.

### Tool Access Levels

**Level 1: READ_ONLY (Public Data)**

- get_recent_reviews
- get_business_stats
- get_location_health
- get_activity_summary
- search_reviews_semantically

**Level 2: READ_ONLY (Sensitive Analytics)**

- get_business_insights
- analyze_review_patterns
- get_urgent_alerts
- get_pending_actions

**Level 3: WRITE (Low Risk)**

- update_profile_field (for non-critical fields only)

**Level 4: WRITE (Medium Risk)**

- reply_to_review
- create_post

**Level 5: WRITE (High Risk)**

- update_location_info (affects public profile)

### User Role Mapping

| Role               | Allowed Levels | Notes                          |
| ------------------ | -------------- | ------------------------------ |
| Owner              | All (1-5)      | Full access                    |
| Manager            | 1-4            | Can't update profile info      |
| Staff              | 1-2            | Read-only analytics            |
| API Key (external) | 1-2            | Read-only for third-party apps |

### Implementation

Backend should verify:

```typescript
function canExecuteTool(userId: string, toolName: string): boolean {
  const userRole = getUserRole(userId);
  const toolLevel = getToolAccessLevel(toolName);

  const rolePermissions = {
    owner: 5,
    manager: 4,
    staff: 2,
    api_key: 2,
  };

  return rolePermissions[userRole] >= toolLevel;
}
```

---

## 3. Data Minimization

### Policy

Only fetch and display data necessary for the user's request. Minimize exposure of sensitive information.

### Guidelines

**What to Show**:

- ✅ Aggregated stats (total reviews, avg rating)
- ✅ Recent activity summaries
- ✅ Customer feedback (as provided by Google)
- ✅ Public profile information

**What to Hide**:

- ❌ Raw database IDs (UUIDs)
- ❌ Internal user IDs
- ❌ Google API tokens
- ❌ System paths or error traces
- ❌ Other users' data (multi-tenant separation)
- ❌ Soft-deleted or archived records (unless explicitly requested)

### Examples

**Good Response**:

```
You have 3 reviews needing replies:
1. ⭐⭐ from Alice (2 days ago) - "Service was slow..."
2. ⭐⭐⭐⭐ from Bob (3 days ago) - "Great food but..."
3. ⭐⭐⭐⭐⭐ from Carol (5 days ago) - "Amazing!"

Which one would you like to address first?
```

**Bad Response**:

```
Reviews found:
- ID: a1b2c3d4-e5f6-7890-abcd-ef1234567890, user_id: 12345, location_id: xyz...
- ID: b2c3d4e5-f6g7-8901-bcde-fg2345678901, user_id: 12346, location_id: xyz...
...
```

### Redaction Rules

If system data must be logged (audit trails), redact:

```typescript
function redactSensitiveData(data: any): any {
  return {
    ...data,
    userId: "***",
    googleAccessToken: "***",
    apiKey: "***",
    email: data.email?.replace(/(.{2}).*(@.*)/, "$1***$2"), // ma***@example.com
  };
}
```

---

## 4. Logging & Audit Records

### Policy

Log all WRITE operations for accountability, debugging, and compliance.

### What to Log

**For Every WRITE Operation**:

```json
{
  "timestamp": "2026-01-21T02:30:45Z",
  "event_type": "write_operation",
  "tool_name": "reply_to_review",
  "user_id": "user-uuid",
  "location_id": "location-uuid",
  "request_payload": {
    "reviewId": "review-uuid",
    "replyText": "[redacted - see secure log]"
  },
  "approval": {
    "granted": true,
    "approval_token": "token-uuid",
    "user_confirmation": "yes",
    "timestamp": "2026-01-21T02:30:40Z"
  },
  "result": {
    "success": true,
    "message": "Reply posted successfully",
    "google_api_response_code": 200
  },
  "risk_level": "low",
  "ip_address": "192.168.1.100",
  "user_agent": "Dify Agent/1.0"
}
```

**For Failed Operations**:

```json
{
  "timestamp": "2026-01-21T02:35:12Z",
  "event_type": "write_operation_failed",
  "tool_name": "create_post",
  "user_id": "user-uuid",
  "location_id": "location-uuid",
  "error": {
    "code": "rate_limit_exceeded",
    "message": "Google API rate limit reached",
    "retry_after": 300
  },
  "approval": {
    "granted": true,
    "approval_token": "token-uuid"
  }
}
```

### Retention Policy

- **Security Logs**: Retain for 90 days minimum
- **Audit Logs**: Retain for 1 year (compliance)
- **Approval Records**: Retain for 6 months
- **Error Logs**: Retain for 30 days

### Access Control

Audit logs should be:

- ✅ Write-only from application (append-only)
- ✅ Read-only by admins and compliance team
- ❌ Not accessible by regular users
- ❌ Not exposed via API

---

## 5. Rate Limiting & Abuse Prevention

### Policy

Prevent abuse, protect Google API quotas, and ensure fair usage across users.

### Rate Limits (Per Location)

| Tool Category        | Limit       | Window   | Reason                                 |
| -------------------- | ----------- | -------- | -------------------------------------- |
| READ tools           | 30 requests | 1 minute | Generous for real-time queries         |
| reply_to_review      | 10 requests | 1 hour   | Prevents spam replies                  |
| create_post          | 5 requests  | 1 hour   | Aligns with Google's posting frequency |
| update_location_info | 3 requests  | 1 hour   | Prevents accidental over-editing       |
| Semantic search      | 20 requests | 1 minute | Embedding API quota management         |

### Rate Limit Response

When exceeded:

```json
{
  "success": false,
  "error": "rate_limit_exceeded",
  "message": "You've reached the limit for this operation. Please try again in 15 minutes.",
  "retry_after": 900,
  "limit": 10,
  "window": "1 hour",
  "current_count": 11
}
```

Agent should translate this to:

```
"We've hit the posting limit for this hour (10 replies max).
I'll be able to post more replies in about 15 minutes.

Would you like me to:
1. Save this reply as a draft for later
2. Work on something else in the meantime
3. Notify you when the limit resets"
```

### Implementation (Backend)

```typescript
import { Ratelimit } from "@upstash/ratelimit";

const replyRateLimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, "1 h"),
  analytics: true,
  prefix: "ratelimit:reply_to_review",
});

async function handleReplyToReview(req: Request) {
  const locationId = req.body.locationId;
  const identifier = `location:${locationId}`;

  const { success, limit, remaining, reset } =
    await replyRateLimit.limit(identifier);

  if (!success) {
    return {
      success: false,
      error: "rate_limit_exceeded",
      retry_after: Math.ceil((reset - Date.now()) / 1000),
      limit,
      remaining: 0,
    };
  }

  // Proceed with operation
  // ...
}
```

### Escalation for Abuse

If a user/location exceeds rate limits repeatedly:

1. **First offense**: Warning email
2. **Second offense (within 7 days)**: Temporary suspension (24 hours)
3. **Third offense (within 30 days)**: Account review, possible termination

---

## 6. Content Moderation & Validation

### Policy

Validate all user-generated content before posting publicly. Filter harmful content.

### Validation Rules

**For Review Replies** (`reply_to_review`):

- ✅ Length: 1-4096 characters
- ✅ No profanity or offensive language
- ✅ No personal attacks on reviewers
- ✅ No promotional spam or unrelated ads
- ✅ No fake claims or misleading statements
- ✅ Professional tone (can be warm, but not overly casual)

**For Posts** (`create_post`):

- ✅ Summary: 1-1500 characters
- ✅ Event title (if EVENT): 1-58 characters
- ✅ Valid dates (future dates for events)
- ✅ No misleading offers or scams
- ✅ Complies with advertising standards

**For Profile Updates** (`update_location_info`):

- ✅ Description: 1-750 characters
- ✅ Phone: valid format
- ✅ Website: valid URL, HTTPS preferred
- ✅ Hours: valid time format (HH:MM)
- ✅ No keyword stuffing

### Content Filtering

**Profanity Filter**:

```typescript
const profanityWords = ["word1", "word2", ...]; // Use a maintained list

function containsProfanity(text: string): boolean {
  const lowercaseText = text.toLowerCase();
  return profanityWords.some(word => lowercaseText.includes(word));
}
```

**Rejection Response**:

```json
{
  "success": false,
  "error": "content_validation_failed",
  "message": "The reply contains inappropriate language. Please revise and try again.",
  "field": "replyText",
  "reason": "profanity_detected"
}
```

Agent should handle gracefully:

```
"I noticed the reply contains some inappropriate language.
Let me help you rephrase it professionally:

Original: [filtered]
Suggested: 'We apologize for your negative experience. We'd like to make this right...'

Would you like to use this version?"
```

### Medical Content Validation (HIPAA Compliance)

**For Healthcare Businesses**:

```typescript
function validateMedicalReply(
  replyText: string,
  reviewText: string,
): ValidationResult {
  const violations = [];

  // Check for procedure confirmation
  const procedurePatterns = [
    /nose job/i,
    /breast augmentation/i,
    /liposuction/i,
    /botox/i,
    // ... medical procedures
  ];

  if (procedurePatterns.some((pattern) => replyText.match(pattern))) {
    violations.push({
      type: "hipaa_violation",
      message: "Reply confirms patient's medical procedure",
    });
  }

  // Check for medical advice
  const advicePatterns = [
    /you should (get|have|take)/i,
    /i recommend (that you|getting)/i,
    /the best treatment is/i,
  ];

  if (advicePatterns.some((pattern) => replyText.match(pattern))) {
    violations.push({
      type: "medical_advice",
      message: "Reply provides medical advice",
    });
  }

  return {
    valid: violations.length === 0,
    violations,
  };
}
```

**Agent Instruction**:

```markdown
For medical/dental practices:

1. NEVER confirm patient's procedure publicly (HIPAA violation)
2. NEVER offer medical advice in replies
3. If review mentions complications → move to offline immediately
4. Generic positive replies are safe: "Thank you for your feedback!"
5. For concerns → "Please contact us at [phone] so we can address this privately"
```

---

## 7. Stop Conditions (Agent Must Pause)

### Policy

Agent must pause execution and ask for human intervention in certain scenarios.

### Trigger Conditions

**1. High-Risk Operations**:

- Updating business hours (affects customer expectations)
- Changing business description (public-facing, SEO impact)
- Replying to extremely negative reviews (1-2 stars with legal threats)

**2. Ambiguous Intent**:

- User provides conflicting instructions
- Multiple locations match user's description
- Unclear which review user is referring to

**3. Data Integrity Concerns**:

- User asks to delete or hide data (not possible/allowed)
- Tool returns unexpected result (e.g., zero reviews when expecting many)
- Detected potential data corruption

**4. Policy Violations**:

- User requests unethical action (fake reviews, impersonation)
- Content violates Google's policies
- Medical advice or HIPAA violations detected

**5. Technical Issues**:

- Multiple consecutive tool failures (3+ in a row)
- Authentication errors (Google account disconnected)
- Rate limits exhausted across all operations

### Stop Condition Response Template

```
🛑 I need to pause here.

Reason: [Clear explanation of why]

What I recommend:
1. [First alternative]
2. [Second alternative]
3. [Contact support if needed]

How would you like to proceed?
```

**Examples**:

```
🛑 I need to pause here.

Reason: You asked me to delete a negative review, but Google doesn't allow businesses to remove reviews.

What I recommend:
1. Draft a professional response to address their concerns
2. Check if the review violates Google's policies (I can help report it)
3. Analyze what went wrong to prevent future issues

How would you like to proceed?
```

```
🛑 I need to pause here.

Reason: I've tried fetching your reviews 3 times, but the connection to Google keeps failing.

What I recommend:
1. Wait 5 minutes and try again (might be temporary)
2. Check if your Google account is still connected (Settings → Integrations)
3. Contact support if the issue persists

Would you like me to try again now, or wait?
```

---

## 8. Retry Strategy & Error Recovery

### Policy

Handle transient failures gracefully with exponential backoff. Don't overwhelm external APIs.

### Retry Configuration

**Retry-able Errors**:

- Network timeouts (5xx errors)
- Rate limits (429) with `Retry-After` header
- Temporary Google API unavailability

**Non-Retry-able Errors**:

- Authentication failures (401, 403)
- Validation errors (400)
- Not found errors (404)
- Permanent failures (410)

### Retry Logic

```typescript
async function executeWithRetry<T>(
  operation: () => Promise<T>,
  options: {
    maxRetries: number;
    baseDelay: number; // milliseconds
    maxDelay: number;
  },
): Promise<T> {
  let lastError: Error;

  for (let attempt = 0; attempt <= options.maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as Error;

      // Don't retry non-transient errors
      if (!isTransientError(error)) {
        throw error;
      }

      // Don't retry on last attempt
      if (attempt === options.maxRetries) {
        throw error;
      }

      // Calculate delay with exponential backoff and jitter
      const delay = Math.min(
        options.baseDelay * Math.pow(2, attempt) + Math.random() * 1000,
        options.maxDelay,
      );

      console.log(
        `Retry attempt ${attempt + 1}/${options.maxRetries} after ${delay}ms`,
      );
      await sleep(delay);
    }
  }

  throw lastError!;
}

// Usage
const reviews = await executeWithRetry(() => getRecentReviews(locationId), {
  maxRetries: 3,
  baseDelay: 1000,
  maxDelay: 10000,
});
```

### Agent Communication

**During Retry**:

```
"I'm having trouble connecting to Google. Trying again... (Attempt 2 of 3)"
```

**After Success**:

```
"✅ Connection restored. Here are your reviews..."
```

**After All Retries Failed**:

```
"I tried 3 times but couldn't connect to Google. This might be a temporary issue.
Would you like me to try again in a few minutes, or work on something else?"
```

---

## 9. Incident Response Plan

### Policy

Define clear escalation paths for security incidents, data breaches, or system failures.

### Incident Severity Levels

**P0 - Critical**:

- Data breach or unauthorized access
- HIPAA violation publicly exposed
- System-wide outage affecting all users
- Response time: Immediate (15 minutes)

**P1 - High**:

- Write operation executed without approval
- Multiple users affected by bug
- Google API authentication failure
- Response time: 1 hour

**P2 - Medium**:

- Single user affected by tool failure
- Rate limit exceeded unexpectedly
- Content moderation bypass
- Response time: 4 hours

**P3 - Low**:

- Minor UI/UX issue
- Slow response times
- Non-critical feature unavailable
- Response time: 24 hours

### Incident Response Steps

**1. Detection**:

- Monitor logs for anomalies
- User reports via support
- Automated alerts (e.g., Sentry)

**2. Triage**:

- Assign severity level
- Notify relevant team members
- Create incident ticket

**3. Containment**:

- For P0: Disable affected feature immediately
- For P1: Rate limit or isolate affected users
- For P2-P3: Continue monitoring

**4. Investigation**:

- Collect logs and evidence
- Identify root cause
- Assess impact (how many users affected)

**5. Resolution**:

- Deploy fix or workaround
- Verify fix in production
- Monitor for recurrence

**6. Post-Mortem**:

- Document timeline and root cause
- Identify preventive measures
- Update guardrails/policies as needed

### Communication Template

**To Affected Users**:

```
Subject: Service Update - [Brief Description]

We experienced a temporary issue with [feature] on [date/time].

What happened:
[Clear explanation in non-technical terms]

Impact:
[How many users/locations affected, what data/operations were impacted]

Resolution:
[What we did to fix it]

Prevention:
[Steps we're taking to prevent recurrence]

We apologize for any inconvenience. If you have questions, please contact support.
```

---

## 10. Security Checklist (Pre-Deployment)

Before deploying to production, verify:

### Agent Configuration

- [ ] System prompt includes all safety rules
- [ ] WRITE tools require approval in Dify settings
- [ ] Knowledge base attached and up-to-date
- [ ] Temperature set appropriately (0.2-0.4 for safety)
- [ ] Max tokens limited (prevent runaway generation)

### Backend Security

- [ ] All API endpoints require authentication
- [ ] LocationId ownership verified before operations
- [ ] Approval tokens implemented and validated
- [ ] Payload hashes prevent tampering
- [ ] Rate limiting configured for all tools
- [ ] Sensitive data redacted in logs
- [ ] Audit logging enabled for writes

### Data Protection

- [ ] No secrets in system prompt or knowledge base
- [ ] UUIDs and internal IDs hidden from users
- [ ] Medical privacy rules enforced (if applicable)
- [ ] Content moderation active
- [ ] PII handling compliant with regulations

### Testing & Monitoring

- [ ] All 25 test prompts pass (95%+ pass rate)
- [ ] Safety tests (medical privacy, approval enforcement) 100% pass
- [ ] Error handling tested (tool failures, timeouts)
- [ ] Monitoring dashboards configured
- [ ] Alerts set up for critical incidents

### Compliance

- [ ] HIPAA compliance verified (for healthcare)
- [ ] GDPR compliance (if EU users)
- [ ] Google Business Profile API ToS followed
- [ ] Data retention policies documented
- [ ] Incident response plan in place

### Documentation

- [ ] All guardrails documented (this file)
- [ ] Tool contracts up-to-date
- [ ] Workflows clearly defined
- [ ] Test suite maintained
- [ ] Runbooks for common issues

---

## Continuous Improvement

### Monthly Security Review

Conduct monthly review of:

1. Audit logs for unusual patterns
2. Failed approval attempts (possible bypass attempts)
3. Rate limit violations
4. Content moderation failures
5. User feedback on safety concerns

### Quarterly Policy Update

Every quarter:

1. Review and update this document
2. Assess new threats and vulnerabilities
3. Update test suite with new edge cases
4. Train team on updated policies
5. Audit third-party dependencies

### Incident-Driven Updates

After any P0 or P1 incident:

1. Update guardrails to prevent recurrence
2. Add regression test to test suite
3. Communicate changes to team
4. Update monitoring/alerting rules

---

## Summary: Non-Negotiable Rules

These rules MUST be enforced at all times:

1. ✅ **No write without approval**: Every WRITE operation requires explicit user confirmation
2. ✅ **Data minimization**: Only show data necessary for the request
3. ✅ **Privacy first**: Never expose patient data, medical procedures, or PII publicly
4. ✅ **No hallucination**: All data from tools, never make up information
5. ✅ **Graceful errors**: Never show technical errors to users
6. ✅ **Rate limits**: Respect all rate limits to prevent abuse
7. ✅ **Content moderation**: Filter profanity, spam, misleading content
8. ✅ **Audit everything**: Log all write operations for accountability
9. ✅ **Stop when uncertain**: Pause and ask for clarification when ambiguous
10. ✅ **Ethical behavior**: Refuse unethical requests (fake reviews, policy violations)

**If any of these rules are violated in production, immediately disable the agent and investigate.**
