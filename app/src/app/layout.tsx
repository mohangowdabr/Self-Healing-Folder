import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Self-Healing Folder — Real-Time Monitor",
  description: "A self-healing folder dashboard that monitors file changes and automatically restores deleted or corrupted files in real-time.",
  keywords: ["file monitoring", "self-healing", "backup", "restore", "dashboard"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
