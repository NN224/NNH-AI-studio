import jsPDF from "jspdf";
import html2canvas from "html2canvas";

export interface PDFExportOptions {
  title: string;
  subtitle?: string;
  orientation?: "portrait" | "landscape";
}

/**
 * Export a DOM element to PDF.
 */
export async function exportElementToPDF(
  elementId: string,
  options: PDFExportOptions,
): Promise<void> {
  const element = document.getElementById(elementId);
  if (!element) {
    throw new Error(`Element with id "${elementId}" not found`);
  }

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    logging: false,
    backgroundColor: "#1c1c1c", // Match dark theme background
    ignoreElements: (el: Element) =>
      (el as HTMLElement).classList?.contains("no-print"),
  });

  const imgData = canvas.toDataURL("image/png");
  const pdf = new jsPDF({
    orientation: options.orientation || "landscape",
    unit: "mm",
    format: "a4",
  });

  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();

  // Header
  pdf.setFontSize(18);
  pdf.text(options.title, 10, 10);
  if ((options.subtitle ?? "") !== "") {
    pdf.setFontSize(12);
    pdf.setTextColor(100);
    pdf.text(options.subtitle ?? "", 10, 16);
  }

  const imgWidth = pdfWidth - 20;
  const imgHeight = (canvas.height * imgWidth) / canvas.width;
  const maxHeight = pdfHeight - 30;

  if (imgHeight > maxHeight) {
    const scaledHeight = maxHeight;
    const scaledWidth = (canvas.width * scaledHeight) / canvas.height;
    pdf.addImage(imgData, "PNG", 10, 20, scaledWidth, scaledHeight);
  } else {
    pdf.addImage(imgData, "PNG", 10, 20, imgWidth, imgHeight);
  }

  const filename = options.title.toLowerCase().replace(/\s+/g, "-");
  pdf.save(`${filename}-${new Date().toISOString().split("T")[0]}.pdf`);
}
