import type { Metadata } from "next";
import "./globals.css";
import { I18nProvider } from "@/lib/i18n/I18nProvider";
import { CartProvider } from "@/lib/CartProvider";
import { SettingsProvider } from "@/lib/SettingsProvider";
import { Toaster } from "react-hot-toast";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FloatingWhatsApp from "@/components/FloatingWhatsApp";

export const metadata: Metadata = {
  title: "Maha Ezzat Pharmacy | صيدلية دكتورة مها عزت",
  description:
    "Order medicines, vitamins, skincare and healthcare essentials online from Maha Ezzat Pharmacy in Kafr El Dawar. Place your order for pharmacy pickup and confirm it via WhatsApp.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <link
          rel="preconnect"
          href="https://fonts.googleapis.com"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning>
        <I18nProvider>
          <SettingsProvider>
            <CartProvider>
              <div className="flex min-h-screen flex-col">
                <Navbar />
                <main className="flex-1">{children}</main>
                <Footer />
              </div>
              <FloatingWhatsApp />
              <Toaster
                position="top-center"
                toastOptions={{
                  style: {
                    background: "#0E6E6B",
                    color: "#fff",
                    fontFamily: "var(--font-body)",
                  },
                }}
              />
            </CartProvider>
          </SettingsProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
