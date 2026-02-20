import { readPdfBuffer } from "./storage";
import { getDocumentProxy, extractText } from "unpdf";

const MAX_TEXT_LENGTH = 150_000;

export async function extractTextFromPdf(relativePath: string): Promise<string> {
  const dataBuffer = await readPdfBuffer(relativePath);
  const data = new Uint8Array(dataBuffer);

  const pdf = await getDocumentProxy(data);
  const { text } = await extractText(pdf, { mergePages: true });

  if (text.length > MAX_TEXT_LENGTH) {
    return text.slice(0, MAX_TEXT_LENGTH) + "\n\n[Text truncated for length.]";
  }
  return text;
}
