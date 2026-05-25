import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Document Processor & Vector Database',
  description: 'Process documents, extract text, create embeddings, and search via FAISS',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
