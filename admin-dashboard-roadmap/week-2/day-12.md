# 📅 Day 12: Export to CSV/Excel

**الأولوية:** 🟡 High | **المدة:** 6-8 ساعات

## 🎯 الأهداف

- ✅ Export users to CSV
- ✅ Export users to Excel (XLSX)
- ✅ Custom field selection
- ✅ Download functionality

## 📋 المهام

### Task 1: Export Action (2h)

```typescript
export const exportUsers = createSafeAction(
  z.object({
    format: z.enum(["csv", "xlsx"]),
    fields: z.array(z.string()),
    filters: z.any().optional(),
  }),
  async (input, ctx) => {
    // Fetch users based on filters
    // Generate CSV or XLSX
    // Return download URL or stream
  },
);
```

### Task 2: Export Dialog Component (2h)

- Dialog with format selection (CSV/Excel)
- Field selection checkboxes
- Preview of data to be exported
- Download button

### Task 3: File Generation (2h)

```bash
pnpm add papaparse xlsx
```

- Use `papaparse` for CSV
- Use `xlsx` for Excel files
- Generate file on server
- Stream to client for download

## ✅ Checklist

- [ ] CSV export works
- [ ] Excel export works
- [ ] Custom field selection
- [ ] File downloads correctly
- [ ] Large datasets handled efficiently
