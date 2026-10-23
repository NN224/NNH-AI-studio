import { getSeoChecklistUiCopy } from "@/lib/seo-checklist-ui";
import { getCategories, TOTAL_ITEMS } from "./checklist-categories";
import { formatLocaleDate } from "@/lib/utils";

export async function generateChecklistPdf(
  checkedItems: Set<string>,
  locale: string,
): Promise<void> {
  const { default: jsPDF } = await import("jspdf");
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 20;
  const contentLocale = locale === "ar" ? "ar" : "en";
  const copy = getSeoChecklistUiCopy(contentLocale);

  // Header
  doc.setFillColor(15, 15, 15);
  doc.rect(0, 0, pageWidth, 45, "F");
  doc.setTextColor(255, 107, 0);
  doc.setFontSize(22);
  doc.setFont("helvetica", "bold");
  doc.text("NNH AI Studio", 20, y + 5);
  doc.setTextColor(200, 200, 200);
  doc.setFontSize(12);
  doc.setFont("helvetica", "normal");
  doc.text(copy.pdf.title, 20, y + 15);

  // Date and progress
  y = 55;
  const totalChecked = checkedItems.size;
  const percentage = Math.round((totalChecked / TOTAL_ITEMS) * 100);
  doc.setTextColor(60, 60, 60);
  doc.setFontSize(10);
  doc.text(
    `${copy.pdf.dateLabel}: ${formatLocaleDate(new Date(), locale)}`,
    20,
    y,
  );
  doc.text(
    `${copy.pdf.progressLabel}: ${totalChecked}/${TOTAL_ITEMS} (${percentage}%)`,
    20,
    y + 6,
  );

  // Overall score box
  y = 75;
  doc.setFillColor(245, 245, 245);
  doc.roundedRect(20, y - 5, pageWidth - 40, 20, 3, 3, "F");
  doc.setTextColor(30, 30, 30);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(`${copy.pdf.overallProgressLabel}: ${percentage}%`, 30, y + 7);

  // Sections
  y = 100;
  for (const category of getCategories(contentLocale)) {
    if (y > 250) {
      doc.addPage();
      y = 20;
    }

    const catChecked = category.items.filter((item) =>
      checkedItems.has(item.id),
    ).length;
    const catPct = Math.round((catChecked / category.items.length) * 100);

    doc.setTextColor(30, 30, 30);
    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.text(
      `${category.title} — ${catPct}% (${catChecked}/${category.items.length})`,
      20,
      y,
    );
    y += 8;

    for (const item of category.items) {
      if (y > 275) {
        doc.addPage();
        y = 20;
      }

      const isChecked = checkedItems.has(item.id);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");

      if (isChecked) {
        doc.setTextColor(22, 163, 74);
        const lines = doc.splitTextToSize(`✓ ${item.label}`, pageWidth - 50);
        doc.text(lines, 25, y);
        y += lines.length * 5;
      } else {
        doc.setTextColor(220, 38, 38);
        const lines = doc.splitTextToSize(`✗ ${item.label}`, pageWidth - 50);
        doc.text(lines, 25, y);
        y += lines.length * 5;
      }
      y += 2;
    }
    y += 6;
  }

  // Footer CTA
  if (y > 240) {
    doc.addPage();
    y = 20;
  }
  y += 10;
  doc.setDrawColor(255, 107, 0);
  doc.setLineWidth(0.5);
  doc.line(20, y, pageWidth - 20, y);
  y += 10;
  doc.setTextColor(255, 107, 0);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text(copy.pdf.automateTitle, 20, y);
  y += 7;
  doc.setTextColor(100, 100, 100);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(copy.pdf.automateDescription, 20, y);
  y += 6;
  doc.setTextColor(59, 130, 246);
  doc.textWithLink(copy.pdf.visitLink, 20, y, { url: "https://nnh.ae" });

  doc.save(copy.pdf.fileName);
}
