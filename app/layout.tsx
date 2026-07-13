import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IMO Operations Console",
  description: "Device fleet, account health, session approval, and live monitoring dashboard"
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
