# 📅 Day 20: Invoice Management

**الأولوية:** 🟢 Medium | **المدة:** 6-8 ساعات

## 🎯 الأهداف

- ✅ Invoices list view
- ✅ Invoice details page
- ✅ PDF invoice generation
- ✅ Manual invoice creation

## 📋 المهام

### Task 1: Invoices Actions (2h)

```typescript
export const listInvoices = createSafeAction(
  z.object({ customerId: z.string().optional() }),
  async (input, ctx) => {
    // Fetch invoices from Stripe
    // Include payment status
  },
);

export const downloadInvoice = createSafeAction(
  z.object({ invoiceId: z.string() }),
  async (input, ctx) => {
    // Generate PDF from invoice data
    // Return download URL
  },
);
```

### Task 2: Invoices Page (2h)

- Invoices table (Number, Customer, Amount, Status, Date)
- Status filters (Paid, Unpaid, Overdue)
- Download PDF button
- Send email button

### Task 3: PDF Generation (2h)

```bash
pnpm add jspdf
```

- Generate professional invoice PDF
- Include company logo and details
- Line items breakdown
- Payment instructions

## ✅ Checklist

- [ ] Invoices list complete
- [ ] PDF generation works
- [ ] Download functionality
- [ ] Email sending works
