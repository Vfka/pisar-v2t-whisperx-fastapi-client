import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "V2T - WhisperX Client",
  description: "Web client for WhisperX API with recording and upload capabilities",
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
