import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RBCC Integrated Management System",
  description: "Royal Bhutan Country Club Ltd - Finance, HR, IT, Legal & Procurement",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
