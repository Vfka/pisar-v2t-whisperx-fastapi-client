import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Писарь - Голос в техст",
  description: "Веб-клиент для WhisperX API с возможностью записи и загрузки файлов",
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
