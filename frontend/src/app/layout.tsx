import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CareerPilot — Your AI Career Co-Pilot",
  description:
    "Upload your CV, let AI hunt jobs, score your fit, draft applications, and track your career progress. Powered by RAG.",
  keywords: ["AI", "career", "job search", "resume", "CV", "RAG", "copilot"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body>{children}</body>
    </html>
  );
}
