import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: 'Pisar (V2T) — WhisperX Fast Transcription',
  description: 'Modern web interface for WhisperX transcription system',
  icons: {
    icon: '/logo.png',
  },
};
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className="min-h-screen bg-background text-foreground antialiased">
        <main className="container mx-auto px-2 md:px-4 py-4 md:py-8 max-w-4xl">
          {children}
        </main>
      </body>    </html>
  );
}
