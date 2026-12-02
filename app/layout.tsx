import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ITSD | Student Technology Support",
  description: "Southwestern University PHINMA IT Service Desk ticketing portal."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
