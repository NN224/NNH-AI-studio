# 📅 Day 24: System Configuration UI

**الأولوية:** 🟢 Medium | **المدة:** 6-8 ساعات

## 🎯 الأهداف

- ✅ System settings page
- ✅ Feature flags management
- ✅ API rate limits configuration
- ✅ Maintenance mode toggle

## 📋 المهام

### Task 1: System Config Schema (1h)

```sql
CREATE TABLE system_config (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  description TEXT,
  updated_at TIMESTAMP DEFAULT NOW(),
  updated_by UUID REFERENCES profiles(id)
);
```

### Task 2: Config Management Actions (2h)

```typescript
export const getSystemConfig = createSafeAction(...);
export const updateSystemConfig = createSafeAction(...);
export const toggleFeatureFlag = createSafeAction(...);
```

### Task 3: Settings Page (3h)

- General settings (App name, logo, etc.)
- Feature flags toggles
- API rate limits inputs
- Maintenance mode toggle
- Danger zone (Reset, Export config)

## ✅ Checklist

- [ ] Settings saved correctly
- [ ] Feature flags work
- [ ] Rate limits enforced
- [ ] Maintenance mode functional
