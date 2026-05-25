import * as fs from 'fs';
import * as path from 'path';
import * as XLSX from 'xlsx';
import Tesseract from 'tesseract.js';
import { FileType, detectFileType } from './fileDetector';

type PdfParseResult = {
  text: string;
};

// Use the library entry directly. The package root contains debug code that
// reads a test PDF when bundled by Next during production builds.
const pdfParse: (buffer: Buffer) => Promise<PdfParseResult> = require('pdf-parse/lib/pdf-parse.js');
const mammoth = require('mammoth');

export async function extractTextFromFile(filePath: string, fileType?: FileType): Promise<string> {
  const detectedType = fileType || detectFileType(filePath);
  const fileContent = fs.readFileSync(filePath);

  try {
    switch (detectedType) {
      case FileType.PDF:
        return await extractFromPDF(fileContent);
      case FileType.DOCX:
        return await extractFromDocx(fileContent);
      case FileType.XLSX:
        return await extractFromExcel(fileContent);
      case FileType.IMAGE:
        return await extractFromImage(filePath);
      case FileType.EMAIL:
        return await extractFromEmail(fileContent);
      case FileType.TEXT:
      case FileType.MARKDOWN:
        return fileContent.toString('utf-8');
      default:
        throw new Error(`Unsupported file type: ${detectedType}`);
    }
  } catch (error) {
    throw new Error(`Failed to extract text from ${detectedType}: ${error}`);
  }
}

async function extractFromPDF(buffer: Buffer): Promise<string> {
  try {
    const pdf = await pdfParse(buffer);
    return pdf.text;
  } catch (error) {
    throw new Error(`PDF parsing failed: ${error}`);
  }
}

async function extractFromDocx(buffer: Buffer): Promise<string> {
  try {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  } catch (error) {
    throw new Error(`DOCX parsing failed: ${error}`);
  }
}

async function extractFromExcel(buffer: Buffer): Promise<string> {
  try {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    let text = '';
    
    workbook.SheetNames.forEach(sheetName => {
      const sheet = workbook.Sheets[sheetName];
      const sheetText = XLSX.utils.sheet_to_txt(sheet);
      text += `Sheet: ${sheetName}\n${sheetText}\n\n`;
    });
    
    return text;
  } catch (error) {
    throw new Error(`Excel parsing failed: ${error}`);
  }
}

async function extractFromImage(_filePath: string): Promise<string> {
  try {
    // Use Tesseract.js for OCR
    const result = await Tesseract.recognize(_filePath, 'eng');
    return result.data.text;
  } catch (error) {
    throw new Error(`Image OCR failed: ${error}`);
  }
}

async function extractFromEmail(buffer: Buffer): Promise<string> {
  try {
    // Simple email text extraction (supports basic .eml format)
    const content = buffer.toString('utf-8');
    const lines = content.split('\n');
    
    let inHeaders = true;
    let text = '';
    
    for (const line of lines) {
      if (inHeaders && line.trim() === '') {
        inHeaders = false;
        continue;
      }
      if (!inHeaders) {
        text += line + '\n';
      }
    }
    
    return text.trim();
  } catch (error) {
    throw new Error(`Email parsing failed: ${error}`);
  }
}
