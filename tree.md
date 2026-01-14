.
├── ADMIN_DASHBOARD_SUMMARY.md
├── CLAUDE.md
├── MEMORY.md
├── app
│   ├── (dashboard)
│   │   ├── dashboard
│   │   │   ├── dashboard-client.tsx
│   │   │   └── page.tsx
│   │   ├── layout-client.tsx
│   │   └── layout.tsx
│   ├── about
│   │   └── page.tsx
│   ├── actions
│   │   ├── admin
│   │   │   ├── activity.ts
│   │   │   ├── alerts.ts
│   │   │   ├── health-checks.ts
│   │   │   ├── revenue.ts
│   │   │   ├── types.ts
│   │   │   └── users.ts
│   │   ├── agent.ts
│   │   ├── ai-description.ts
│   │   ├── ai-reply.ts
│   │   ├── analytics.ts
│   │   ├── attributes.ts
│   │   ├── auth.ts
│   │   ├── brand-dna.ts
│   │   ├── briefing.ts
│   │   ├── dna-versions.ts
│   │   ├── embeddings.ts
│   │   ├── improvement-plans.ts
│   │   ├── knowledge-base.ts
│   │   ├── location-settings.ts
│   │   ├── locations.ts
│   │   ├── media.ts
│   │   ├── notification-preferences.ts
│   │   ├── owner
│   │   │   ├── advanced-code-audit.ts
│   │   │   ├── code-audit.ts
│   │   │   ├── diagnostics.ts
│   │   │   ├── owner-health.ts
│   │   │   └── sentry.ts
│   │   ├── performance.ts
│   │   ├── post-templates.ts
│   │   ├── posts.ts
│   │   ├── public-chat.ts
│   │   ├── rank-tracker.ts
│   │   ├── review-patterns.ts
│   │   ├── reviews.ts
│   │   ├── search.ts
│   │   ├── seo-rankings.ts
│   │   ├── stripe.ts
│   │   ├── subscription.ts
│   │   └── sync-enhanced.ts
│   ├── api
│   │   ├── chat
│   │   │   └── route.ts
│   │   ├── health
│   │   │   └── route.ts
│   │   ├── inngest
│   │   │   └── route.ts
│   │   ├── notifications
│   │   │   └── route.ts
│   │   ├── reviews
│   │   │   └── route.ts
│   │   ├── semantic-search
│   │   │   └── route.ts
│   │   └── status
│   │   └── route.ts
│   ├── auth
│   │   ├── callback
│   │   │   └── route.ts
│   │   └── supabase
│   │   └── route.ts
│   ├── changelog
│   │   ├── changelog.css
│   │   └── page.tsx
│   ├── contact
│   │   └── page.tsx
│   ├── data
│   │   ├── agent.ts
│   │   ├── insights.ts
│   │   ├── locations.ts
│   │   ├── posts.ts
│   │   ├── reviews.ts
│   │   └── settings.ts
│   ├── error.tsx
│   ├── features
│   │   └── page.tsx
│   ├── forgot-password
│   │   └── page.tsx
│   ├── global-error.tsx
│   ├── globals.css
│   ├── layout.tsx
│   ├── login
│   │   └── page.tsx
│   ├── not-found.tsx
│   ├── onboarding
│   │   └── page.tsx
│   ├── page.tsx
│   ├── pricing
│   │   ├── page.tsx
│   │   └── pricing-content.tsx
│   ├── privacy
│   │   └── page.tsx
│   ├── providers.tsx
│   ├── reset-password
│   │   └── page.tsx
│   ├── signup
│   │   └── page.tsx
│   ├── sitemap.ts
│   ├── status
│   │   └── page.tsx
│   └── terms
│   └── page.tsx
├── components
│   ├── admin
│   │   ├── activity-feed.tsx
│   │   ├── alerts-card.tsx
│   │   ├── auto-refresh-wrapper.tsx
│   │   ├── bulk-action-toolbar.tsx
│   │   ├── delete-user-dialog.tsx
│   │   ├── embedding-management-with-selector.tsx
│   │   ├── embedding-management.tsx
│   │   ├── export-dialog.tsx
│   │   ├── health-history-chart.tsx
│   │   ├── health-log-table.tsx
│   │   ├── pagination-controls.tsx
│   │   ├── quick-stats-card.tsx
│   │   ├── reactivate-user-dialog.tsx
│   │   ├── refresh-button.tsx
│   │   ├── revenue-line-chart.tsx
│   │   ├── revenue-pie-chart.tsx
│   │   ├── search-input.tsx
│   │   ├── subscription-actions.tsx
│   │   ├── suspend-user-dialog.tsx
│   │   ├── system-status-card.tsx
│   │   ├── top-customers-table.tsx
│   │   ├── user-activity-timeline.tsx
│   │   └── users-table.tsx
│   ├── agent
│   │   ├── README.md
│   │   ├── agent-interface.tsx
│   │   ├── approval-dialog.tsx
│   │   ├── chat-loading.tsx
│   │   ├── context-provider.tsx
│   │   ├── empty-chat-state.tsx
│   │   ├── markdown-renderer.tsx
│   │   ├── pending-approvals-banner.tsx
│   │   ├── thought-process.tsx
│   │   └── tool-ui
│   │   ├── action-list-card.tsx
│   │   ├── index.ts
│   │   ├── post-preview-card.tsx
│   │   └── reply-approval-card.tsx
│   ├── auth
│   │   ├── auth-components.tsx
│   │   ├── auth-layout.tsx
│   │   ├── forgot-password-form.tsx
│   │   ├── index.ts
│   │   ├── login-form.tsx
│   │   ├── reset-password-form.tsx
│   │   └── signup-form.tsx
│   ├── business-dna
│   │   └── knowledge-base-manager.tsx
│   ├── changelog
│   │   ├── changelog-layout.tsx
│   │   ├── index.ts
│   │   └── timeline-item.tsx
│   ├── chat-widget
│   │   ├── chat-bubble.tsx
│   │   ├── chat-header.tsx
│   │   ├── chat-input.tsx
│   │   ├── chat-messages.tsx
│   │   ├── chat-widget.tsx
│   │   ├── chat-window.tsx
│   │   ├── contact-options.tsx
│   │   ├── handoff-prompt.tsx
│   │   ├── index.ts
│   │   ├── quick-actions.tsx
│   │   ├── typing-indicator.tsx
│   │   └── widget-provider.tsx
│   ├── dropzone.tsx
│   ├── landing
│   │   ├── index.ts
│   │   └── trust-bar.tsx
│   ├── layout
│   │   ├── app-sidebar.tsx
│   │   ├── beta-banner.tsx
│   │   ├── dashboard-footer.tsx
│   │   ├── global-sync-button.tsx
│   │   ├── header.tsx
│   │   └── location-sync-button.tsx
│   ├── locations
│   │   ├── ai-description-generator.tsx
│   │   ├── ai-insights-banner.tsx
│   │   ├── attributes-editor.tsx
│   │   ├── brand-dna-editor.tsx
│   │   ├── business-info
│   │   │   ├── attributes-edit-sheet.tsx
│   │   │   ├── basic-info-edit-sheet.tsx
│   │   │   ├── business-info-section.tsx
│   │   │   ├── business-links-card.tsx
│   │   │   ├── description-edit-sheet.tsx
│   │   │   ├── hours-edit-sheet.tsx
│   │   │   ├── index.ts
│   │   │   ├── missing-info-grid.tsx
│   │   │   ├── service-area-edit-sheet.tsx
│   │   │   └── social-edit-sheet.tsx
│   │   ├── business-preview.tsx
│   │   ├── category-search.tsx
│   │   ├── command-center-card.tsx
│   │   ├── empty-state.tsx
│   │   ├── hours-editor.tsx
│   │   ├── hours-templates.tsx
│   │   ├── index.ts
│   │   ├── location-card.tsx
│   │   ├── locations-container.tsx
│   │   ├── locations-map.tsx
│   │   ├── locations-page-content.tsx
│   │   ├── locations-skeleton.tsx
│   │   ├── locations-split-view.tsx
│   │   ├── media-uploader.tsx
│   │   ├── pagination.tsx
│   │   ├── profile-audit.tsx
│   │   ├── shared
│   │   │   └── index.tsx
│   │   ├── social-profiles-editor.tsx
│   │   ├── sync-progress-bar.tsx
│   │   └── sync-prompt-banner.tsx
│   ├── marketing
│   │   ├── cta-section.tsx
│   │   ├── faq.tsx
│   │   ├── feature-grid.tsx
│   │   ├── hero-section.tsx
│   │   ├── how-it-works.tsx
│   │   ├── index.ts
│   │   ├── logo-ticker.tsx
│   │   ├── pricing.tsx
│   │   ├── site-footer.tsx
│   │   ├── site-header.tsx
│   │   ├── stats-section.tsx
│   │   └── testimonials.tsx
│   ├── posts
│   │   ├── create-post-modal.tsx
│   │   └── index.ts
│   ├── pricing
│   │   └── checkout-button.tsx
│   ├── reviews
│   │   ├── ai-reply-dialog.tsx
│   │   ├── get-review-link-dialog.tsx
│   │   ├── index.ts
│   │   ├── rating-recovery-hero.tsx
│   │   ├── recovery-actions.tsx
│   │   ├── review-card-new.tsx
│   │   ├── review-filters.tsx
│   │   ├── review-insights-sidebar.tsx
│   │   ├── review-pagination.tsx
│   │   ├── review-poster-dialog.tsx
│   │   ├── review-stats.tsx
│   │   ├── selected-reviews-bar.tsx
│   │   └── view-plan-dialog.tsx
│   ├── semantic-search
│   │   ├── semantic-search-with-selector.tsx
│   │   └── semantic-search.tsx
│   ├── sentry-toolbar.tsx
│   ├── settings
│   │   └── google-connection-card.tsx
│   ├── shared
│   │   ├── index.ts
│   │   └── profile-score.tsx
│   ├── theme-provider.tsx
│   └── ui
│   ├── accordion.tsx
│   ├── alert-dialog.tsx
│   ├── alert.tsx
│   ├── avatar.tsx
│   ├── badge.tsx
│   ├── button.tsx
│   ├── calendar.tsx
│   ├── card.tsx
│   ├── checkbox.tsx
│   ├── collapsible.tsx
│   ├── command.tsx
│   ├── dialog.tsx
│   ├── dropdown-menu.tsx
│   ├── dropzone.tsx
│   ├── empty-state.tsx
│   ├── form.tsx
│   ├── hover-card.tsx
│   ├── infinite-list.tsx
│   ├── input.tsx
│   ├── label.tsx
│   ├── language-switcher.tsx
│   ├── location-selector-wrapper.tsx
│   ├── popover.tsx
│   ├── progress.tsx
│   ├── radio-group.tsx
│   ├── scroll-area.tsx
│   ├── select.tsx
│   ├── separator.tsx
│   ├── sheet.tsx
│   ├── skeleton-section.tsx
│   ├── skeleton.tsx
│   ├── skeletons
│   │   ├── index.ts
│   │   ├── location-card-skeleton.tsx
│   │   ├── review-card-skeleton.tsx
│   │   ├── stats-card-skeleton.tsx
│   │   └── table-skeleton.tsx
│   ├── slider.tsx
│   ├── star-rating.tsx
│   ├── switch.tsx
│   ├── table.tsx
│   ├── tabs.tsx
│   ├── textarea.tsx
│   ├── theme-toggle.tsx
│   ├── toast.tsx
│   ├── toggle-group.tsx
│   ├── toggle.tsx
│   └── tooltip.tsx
├── components.json
├── config
│   └── changelog.ts
├── drizzle
│   ├── 0000_bored_queen_noir.sql
│   ├── 0001_add-social-profiles.sql
│   ├── 0002_absurd_vulcan.sql
│   ├── 0003_cloudy_scourge.sql
│   ├── 0004_aromatic_ezekiel_stane.sql
│   ├── 0005_shiny_maginty.sql
│   ├── 0006_add_special_hours.sql
│   ├── 0006_pink_phil_sheldon.sql
│   ├── 0007_drop_qna_tables.sql
│   ├── 0008_add_chats_and_messages.sql
│   ├── 0008_daffy_absorbing_man.sql
│   ├── 0009_add_location_media.sql
│   ├── 0009_high_korg.sql
│   ├── 0010_agent_interactions.sql
│   ├── 0011_round_mikhail_rasputin.sql
│   ├── 0012_broken_nocturne.sql
│   ├── 0012_vector_embeddings_semantic_search.sql
│   ├── 0013_majestic_master_chief.sql
│   ├── 0014_add-media-table.sql
│   ├── 0015_add_keyword_task_tracking.sql
│   ├── 0016_great_alice.sql
│   ├── 0017_even_mockingbird.sql
│   ├── 0018_add_composite_indexes.sql
│   ├── 0019_add_sync_status_tracking.sql
│   ├── 0020_plain_mulholland_black.sql
│   ├── 0021_heavy_pride.sql
│   ├── 0022_tired_blindfold.sql
│   ├── 0023_modern_scourge.sql
│   ├── 0024_gigantic_sharon_ventura.sql
│   ├── 0025_luxuriant_franklin_richards.sql
│   ├── 0026_curly_ikaris.sql
│   ├── 0027_clumsy_forge.sql
│   ├── 0028_complete_firestar.sql
│   ├── 0029_add_user_suspension_deletion_fields.sql
│   ├── 0030_add_subscriptions_and_revenue_metrics.sql
│   ├── 0031_gifted_christian_walker.sql
│   ├── 0032_eager_mulholland_black.sql
│   ├── 0033_pretty_jack_power.sql
│   ├── 0034_premium_zaladane.sql
│   └── meta
│   ├── 0000_snapshot.json
│   ├── 0001_snapshot.json
│   ├── 0002_snapshot.json
│   ├── 0003_snapshot.json
│   ├── 0004_snapshot.json
│   ├── 0005_snapshot.json
│   ├── 0006_snapshot.json
│   ├── 0008_snapshot.json
│   ├── 0009_snapshot.json
│   ├── 0010_snapshot.json
│   ├── 0011_snapshot.json
│   ├── 0012_snapshot.json
│   ├── 0013_snapshot.json
│   ├── 0014_snapshot.json
│   ├── 0015_snapshot.json
│   ├── 0016_snapshot.json
│   ├── 0017_snapshot.json
│   ├── 0018_snapshot.json
│   ├── 0019_snapshot.json
│   ├── 0020_snapshot.json
│   ├── 0021_snapshot.json
│   ├── 0022_snapshot.json
│   ├── 0023_snapshot.json
│   ├── 0024_snapshot.json
│   ├── 0025_snapshot.json
│   ├── 0026_snapshot.json
│   ├── 0027_snapshot.json
│   ├── 0028_snapshot.json
│   ├── 0029_snapshot.json
│   ├── 0030_snapshot.json
│   ├── 0031_snapshot.json
│   ├── 0032_snapshot.json
│   ├── 0033_snapshot.json
│   ├── 0034_snapshot.json
│   └── \_journal.json
├── drizzle.config.ts
├── eslint.config.mjs
├── hooks
│   ├── use-ai-post-generator.ts
│   ├── use-debounce.ts
│   ├── use-infinite-query.ts
│   ├── use-media-query.ts
│   ├── use-post-templates.ts
│   ├── use-server-action.ts
│   ├── use-supabase-upload.ts
│   ├── use-toast.ts
│   ├── use-user-plan.ts
│   └── use-widget-chat.ts
├── i18n
│   └── request.ts
├── instrumentation.ts
├── jest.config.ts
├── lib
│   ├── admin-logger.ts
│   ├── agent
│   │   └── actions.ts
│   ├── ai
│   │   ├── README.md
│   │   ├── TROUBLESHOOTING.md
│   │   ├── adapter.ts
│   │   ├── autonomous
│   │   │   ├── action-executor.ts
│   │   │   ├── anomaly-detector.ts
│   │   │   └── index.ts
│   │   ├── competitive
│   │   │   ├── google-places.ts
│   │   │   └── index.ts
│   │   ├── config.ts
│   │   ├── data
│   │   │   └── intent-embeddings.json
│   │   ├── embeddings.ts
│   │   ├── examples
│   │   │   ├── agent-architecture.ts
│   │   │   ├── chat-route-integration.example.ts
│   │   │   ├── index.ts
│   │   │   ├── overview-agent.example.ts
│   │   │   ├── prompt-templates.ts
│   │   │   ├── reviews-agent.example.ts
│   │   │   └── tools-registry.ts
│   │   ├── generate-reply.ts
│   │   ├── memory
│   │   │   ├── index.ts
│   │   │   └── memory-injector.ts
│   │   ├── predictions
│   │   │   └── index.ts
│   │   ├── prompts
│   │   │   ├── context-builder.ts
│   │   │   ├── core.ts
│   │   │   ├── debug.ts
│   │   │   ├── helpers.ts
│   │   │   ├── index.ts
│   │   │   ├── owner-mode.ts
│   │   │   ├── post-generator.ts
│   │   │   ├── specialists.ts
│   │   │   ├── tools-guide.ts
│   │   │   └── widget-mode.ts
│   │   ├── prompts.ts
│   │   ├── review-analysis
│   │   │   ├── index.ts
│   │   │   ├── pattern-detector.ts
│   │   │   └── response-strategies.ts
│   │   ├── semantic-router.ts
│   │   └── tools.ts
│   ├── analytics
│   │   └── stats.ts
│   ├── audit.ts
│   ├── billing-gate.ts
│   ├── business-dna
│   │   └── extractors.ts
│   ├── cache.ts
│   ├── config
│   │   ├── owner.ts
│   │   └── subscription-plans.ts
│   ├── db
│   │   ├── admin-helpers.ts
│   │   ├── index.ts
│   │   ├── inngest-db.ts
│   │   ├── schema.ts
│   │   └── schema.ts.tmp
│   ├── email
│   │   ├── send-email.ts
│   │   └── templates
│   │   ├── critical-alert.ts
│   │   └── daily-summary.ts
│   ├── google
│   │   ├── api-client.ts
│   │   ├── auth.ts
│   │   └── posts.ts
│   ├── hooks
│   │   └── use-optimistic-action.ts
│   ├── i18n
│   │   └── locale.ts
│   ├── inngest
│   │   ├── client.ts
│   │   ├── functions
│   │   │   ├── ai-processor.ts
│   │   │   ├── autonomous-agent.ts
│   │   │   ├── batch-reply.ts
│   │   │   ├── cleanup-old-logs.ts
│   │   │   ├── competitive.ts
│   │   │   ├── cron-scheduler.ts
│   │   │   ├── index.ts
│   │   │   ├── memory-processor.ts
│   │   │   ├── monitor-system-health.ts
│   │   │   ├── notifications.ts
│   │   │   ├── post-publisher.ts
│   │   │   ├── predictions.ts
│   │   │   ├── review-analyzer.ts
│   │   │   ├── send-critical-alert.ts
│   │   │   ├── send-daily-summary.ts
│   │   │   ├── sync-location-dna.ts
│   │   │   ├── sync-location-kb.ts
│   │   │   ├── sync-locations.ts
│   │   │   ├── sync-media.ts
│   │   │   ├── sync-orchestrator.ts
│   │   │   ├── sync-posts.ts
│   │   │   └── sync-reviews.ts
│   │   └── utils
│   │   └── auth.ts
│   ├── notifications
│   │   ├── channels
│   │   │   └── email.ts
│   │   └── index.ts
│   ├── profile
│   │   └── score-calculator.ts
│   ├── rate-limit.ts
│   ├── safe-action.ts
│   ├── seo
│   │   └── rank-service.ts
│   ├── store
│   │   └── agent-store.ts
│   ├── stripe.ts
│   ├── supabase
│   │   ├── client.ts
│   │   ├── middleware.ts
│   │   └── server.ts
│   ├── types
│   │   └── location.ts
│   ├── utils.ts
│   └── validations
│   ├── media.ts
│   └── post.ts
├── messages
│   ├── ar.json
│   ├── en.json
│   ├── extraction-report.json
│   └── translation-report.json
├── middleware.ts
├── next-env.d.ts
├── next.config.mjs
├── nixpacks.toml
├── package-lock.json
├── package.json
├── playwright.config.ts
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── postcss.config.mjs
├── public
│   ├── apple-touch-icon.png
│   ├── favicon-16x16.png
│   ├── favicon-32x32.png
│   ├── favicon.ico
│   ├── favicon.png
│   ├── maintenance.html
│   ├── mockServiceWorker.js
│   ├── nnh-logo.png
│   ├── og-image.png
│   └── robots.txt
├── railway.toml
├── sentry.client.config.ts
├── sentry.edge.config.ts
├── sentry.server.config.ts
├── sonar-project.properties
├── start.sh
├── supabase
│   ├── config.toml
│   ├── migrations
│   │   ├── 20241228000000_add_review_embeddings.sql
│   │   ├── 20241228100000_storage_buckets.sql
│   │   ├── 20241229100000_update_embedding_dimensions.sql
│   │   └── 20260109231101_admin_tables_rls.sql
│   └── rls-policies.sql
├── tests
│   ├── e2e
│   │   ├── golden-path.spec.ts
│   │   ├── performance.spec.ts
│   │   └── visual.spec.ts
│   ├── integration
│   │   ├── ai-tools.test.ts
│   │   ├── inngest.test.ts
│   │   └── jest.config.mjs
│   ├── mocks
│   │   ├── browser.ts
│   │   ├── handlers.ts
│   │   ├── server.ts
│   │   └── supabase.ts
│   ├── setup.ts
│   ├── unit
│   │   ├── accessibility.test.tsx
│   │   ├── example.test.ts
│   │   ├── safe-action.test.ts
│   │   ├── schema.test.ts
│   │   └── utils.test.ts
│   └── utils
│   └── test-helpers.ts
├── tree.md
├── tree.txt
├── tsconfig.json
├── tsconfig.tsbuildinfo
└── دمج الفيديو والمحتوى المرئي (The Video S.ini

100 directories, 516 files
