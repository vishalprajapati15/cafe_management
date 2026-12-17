import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cafe Financial Dashboard",
  description: "Financial management dashboard for a cyber cafe / digital service center",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body>
        {children}
        <Toaster
          theme="dark"
          position="top-right"
          toastOptions={{
            style: {
              background: "#121A2B",
              border: "1px solid rgba(148,163,184,0.16)",
              color: "#F8FAFC",
            },
          }}
        />
      </body>
    </html>
  );
}
