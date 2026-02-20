import { readPdfBuffer } from "./storage";
import { getDocumentProxy, getResolvedPDFJS } from "unpdf";

const MAX_TEXT_LENGTH = 150_000;

export interface ProgressCallback {
  (progress: {
    page: number;
    totalPages: number;
    wordsScanned: number;
    textExtracted: string;
  }): void;
}

// Helper function to extract text from a single page using PDF.js
async function extractTextFromPage(page: any): Promise<string> {
  const textContent = await page.getTextContent();
  return textContent.items
    .map((item: any) => item.str)
    .join(" ");
}

export async function extractTextFromPdf(
  relativePath: string,
  onProgress?: ProgressCallback,
): Promise<string> {
  const dataBuffer = await readPdfBuffer(relativePath);
  const data = new Uint8Array(dataBuffer);

  // Get PDF.js document for page-by-page extraction
  const pdfjs = await getResolvedPDFJS();
  const loadingTask = pdfjs.getDocument({ data });
  const doc = await loadingTask.promise;
  const numPages = doc.numPages;

  let allText = "";
  let totalWords = 0;

  // Extract text page by page to track real progress
  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const page = await doc.getPage(pageNum);
    const pageText = await extractTextFromPage(page);
    
    allText += pageText + "\n\n";
    
    // Count words (simple word count)
    const words = pageText.trim().split(/\s+/).filter((w) => w.length > 0);
    totalWords += words.length;

    // Report progress after each page
    if (onProgress) {
      onProgress({
        page: pageNum,
        totalPages: numPages,
        wordsScanned: totalWords,
        textExtracted: allText,
      });
    }
  }

  if (allText.length > MAX_TEXT_LENGTH) {
    return allText.slice(0, MAX_TEXT_LENGTH) + "\n\n[Text truncated for length.]";
  }
  return allText.trim();
}
