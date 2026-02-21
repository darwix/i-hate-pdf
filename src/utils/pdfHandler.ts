import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';

/**
 * Merges multiple PDF files into a single PDF.
 * @param files - Array of File objects representing the PDFs to merge.
 * @returns The merged PDF as a Uint8Array.
 */
export async function mergePdfs(files: File[]): Promise<Uint8Array> {
  const mergedPdf = await PDFDocument.create();

  for (const file of files) {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await PDFDocument.load(arrayBuffer);
    const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
    copiedPages.forEach((page) => mergedPdf.addPage(page));
  }

  const mergedPdfFile = await mergedPdf.save();
  return mergedPdfFile;
}

/**
 * Trigger a download of the merged PDF.
 * @param pdfBytes - The PDF data.
 * @param filename - The name of the file to download.
 */
export function downloadPdf(pdfBytes: Uint8Array, filename: string): void {
  const blob = new Blob([pdfBytes as unknown as BlobPart], { type: 'application/pdf' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Generates a filename with the current timestamp.
 * Format: merged_YYYYMMDD_HHMMSS.pdf
 */
export function generateTimestampedFilename(): string {
  const now = new Date();
  const pad = (num: number) => num.toString().padStart(2, '0');
  
  const year = now.getFullYear();
  const month = pad(now.getMonth() + 1);
  const day = pad(now.getDate());
  const hours = pad(now.getHours());
  const minutes = pad(now.getMinutes());
  const seconds = pad(now.getSeconds());

  return `merged_${year}${month}${day}_${hours}${minutes}${seconds}.pdf`;
}

/**
 * Gets the total number of pages in a PDF file.
 */
export async function getPageCount(file: File): Promise<number> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await PDFDocument.load(arrayBuffer);
  return pdf.getPageCount();
}

/**
 * Creates a new PDF by removing specified pages from the original.
 * @param file - The original PDF file.
 * @param pagesToDelete - Array of page numbers to delete (1-based index).
 */
export async function deletePages(file: File, pagesToDelete: number[]): Promise<Uint8Array> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await PDFDocument.load(arrayBuffer);
  const newPdf = await PDFDocument.create();
  
  const totalPages = pdf.getPageCount();
  const pageIndicesToKeep: number[] = [];

  for (let i = 0; i < totalPages; i++) {
    // Check if current page (i + 1) is in the deletion list
    if (!pagesToDelete.includes(i + 1)) {
      pageIndicesToKeep.push(i);
    }
  }

  if (pageIndicesToKeep.length > 0) {
    const copiedPages = await newPdf.copyPages(pdf, pageIndicesToKeep);
    copiedPages.forEach((page) => newPdf.addPage(page));
  }

  return await newPdf.save();
}

/**
 * Splits a PDF into multiple PDFs based on provided ranges.
 * @param file The original PDF file.
 * @param ranges Array of {from, to} (1-based indices).
 */
export async function splitPdfByRanges(file: File, ranges: { from: number; to: number }[]): Promise<Uint8Array[]> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await PDFDocument.load(arrayBuffer);
  const splitPdfs: Uint8Array[] = [];

  for (const range of ranges) {
    const newPdf = await PDFDocument.create();
    const indices = [];
    for (let i = range.from - 1; i < range.to; i++) {
      if (i >= 0 && i < pdf.getPageCount()) {
        indices.push(i);
      }
    }
    if (indices.length > 0) {
      const copiedPages = await newPdf.copyPages(pdf, indices);
      copiedPages.forEach((page) => newPdf.addPage(page));
      splitPdfs.push(await newPdf.save());
    }
  }

  return splitPdfs;
}

/**
 * Creates a ZIP file containing multiple PDF documents.
 * @param pdfs Array of {name, bytes} objects.
 */
export async function createZipFromPdfs(pdfs: { name: string; bytes: Uint8Array }[]): Promise<Uint8Array> {
  const zip = new JSZip();
  pdfs.forEach((pdf) => {
    zip.file(pdf.name, pdf.bytes);
  });
  return await zip.generateAsync({ type: 'uint8array' });
}

/**
 * Trigger download for any Uint8Array data.
 */
export function downloadFile(data: Uint8Array, filename: string, type: string): void {
  const blob = new Blob([data as unknown as BlobPart], { type });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
