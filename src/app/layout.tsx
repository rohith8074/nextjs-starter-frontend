import type { Metadata } from "next";
import { DM_Sans } from 'next/font/google'
import "./globals.css";
import StoreProvider from "./StoreProvider";
import SidebarLayout from "@/components/sidebar/SidebarLayout";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ['100', '200', '300', '400', '500', '600', '700', '800', '900', '1000'],
});

export const metadata: Metadata = {
  title: "Lyzr Agent",
  description: "Powered by Lyzr AI",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${dmSans.className} antialiased`}
      >
        <StoreProvider><SidebarLayout>{children}</SidebarLayout></StoreProvider>
      </body>
    </html>
  );
}
