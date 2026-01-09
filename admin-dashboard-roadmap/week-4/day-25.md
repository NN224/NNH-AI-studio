# 📅 Day 25: Reports Generator

**الأولوية:** 🟢 Medium | **المدة:** 6-8 ساعات

## 🎯 الأهداف

- ✅ Custom report builder
- ✅ Scheduled reports
- ✅ Multiple export formats (PDF, Excel, CSV)
- ✅ Email delivery

## 📋 المهام

### Task 1: Report Templates (2h)

- User activity report
- Revenue report
- AI usage report
- System health report
- Custom report builder

### Task 2: Report Generation Action (2h)

```typescript
export const generateReport = createSafeAction(
  z.object({
    type: z.enum(["users", "revenue", "ai_usage", "system_health"]),
    format: z.enum(["pdf", "xlsx", "csv"]),
    dateRange: z.object({ start: z.date(), end: z.date() }),
  }),
  async (input, ctx) => {
    // Fetch data based on type
    // Generate file in requested format
    // Return download URL
  },
);
```

### Task 3: Reports Page (2h)

- Report type selector
- Date range picker
- Format selector
- Generate button
- Recent reports list
- Schedule report feature

## ✅ Checklist

- [ ] All report types work
- [ ] All formats generate correctly
- [ ] Download functionality works
- [ ] Scheduled reports functional
