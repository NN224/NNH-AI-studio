<!--
Sync Impact Report:
Version: 0.0.0 → 1.0.0 (Initial constitution creation)
Modified principles: N/A (new file)
Added sections: Core Principles (4 principles), Quality Gates, Governance
Removed sections: N/A
Templates requiring updates:
  ✅ plan-template.md - Constitution Check section exists and aligns
  ✅ spec-template.md - No direct constitution references, compatible
  ✅ tasks-template.md - No direct constitution references, compatible
Follow-up TODOs: None
-->

# NNH AI Studio Constitution

## Core Principles

### I. Code Quality (NON-NEGOTIABLE)

All code MUST adhere to strict quality standards. TypeScript strict mode is mandatory with zero tolerance for `any` types. All inputs MUST be validated using Zod schemas. Code MUST be self-documenting with clear naming conventions and explicit type annotations. Functions MUST be single-purpose with clear responsibilities. Code reviews MUST verify type safety, validation coverage, and adherence to project patterns before merge approval.

**Rationale**: Type safety and validation prevent runtime errors, reduce debugging time, and ensure maintainability as the codebase scales. Self-documenting code reduces cognitive load and onboarding time.

### II. Testing Standards (NON-NEGOTIABLE)

All features MUST have corresponding tests before implementation. Test-Driven Development (TDD) is the preferred approach: write tests first, ensure they fail, then implement to pass. Integration tests are REQUIRED for all user-facing workflows, API contracts, and cross-service communication. Unit tests MUST cover business logic, validation, and error handling. Test coverage MUST be maintained above 80% for critical paths. All tests MUST be deterministic and runnable in CI/CD pipelines.

**Rationale**: Comprehensive testing prevents regressions, enables confident refactoring, and serves as living documentation. TDD ensures requirements are clearly understood before implementation begins.

### III. User Experience Consistency

All user-facing interfaces MUST follow established design patterns and component libraries (Shadcn/ui). UI components MUST be accessible (WCAG 2.1 AA minimum), responsive across device sizes, and support internationalization (i18n) for all text content. User interactions MUST provide immediate feedback (loading states, success/error messages). Navigation patterns MUST be consistent across all pages. All user-facing text MUST use translation keys—no hardcoded strings.

**Rationale**: Consistent UX reduces user confusion, improves accessibility, and enables efficient feature development through reusable components. Internationalization ensures global reach.

### IV. Performance Requirements

All API endpoints and data operations MUST meet defined performance targets. Server Actions MUST complete within 200ms for p95 latency. Database queries MUST be optimized with proper indexing and avoid N+1 patterns. Background jobs MUST be used for operations exceeding 500ms or requiring external API calls. Client-side rendering MUST be minimized in favor of Server Components. Images MUST be optimized and lazy-loaded. Bundle sizes MUST be monitored and optimized to prevent regression.

**Rationale**: Performance directly impacts user satisfaction and business metrics. Fast response times reduce bounce rates and improve conversion. Background job patterns prevent timeouts and improve reliability.

## Quality Gates

All code changes MUST pass automated quality checks before merge:

- **Type Safety**: TypeScript compilation with strict mode (zero errors)
- **Linting**: ESLint passes with no warnings
- **Testing**: All tests pass, coverage maintained above threshold
- **Performance**: No regression in Lighthouse scores or API response times
- **Security**: Automated security scanning (Snyk) with zero high/critical issues
- **Accessibility**: Automated a11y checks pass for new UI components

## Development Workflow

Code reviews MUST verify constitution compliance. All PRs MUST include:

- Type-safe implementation with proper validation
- Tests covering new functionality
- Performance impact assessment for data-heavy operations
- Accessibility verification for UI changes
- Translation keys for all user-facing text

Complexity MUST be justified. Any deviation from these principles requires explicit documentation of the rationale and approval from technical leadership.

## Governance

This constitution supersedes all other coding practices and guidelines. Amendments require:

1. Documentation of the proposed change and rationale
2. Review and approval from technical leadership
3. Update to this document with version increment
4. Propagation of changes to affected templates and documentation
5. Communication to all team members

All PRs and code reviews MUST verify compliance with these principles. Use `.ai-docs/` folder for runtime development guidance and project-specific patterns.

**Version**: 1.0.0 | **Ratified**: 2026-01-27 | **Last Amended**: 2026-01-27
