import type { Metadata } from "next";
import "./globals.css";
import ChatBot from "./components/ChatBot";
import ConfigureAmplifyClientSide from "./amplify-cognito-config";
import "@aws-amplify/ui-react/styles.css";

export const metadata: Metadata = {
  title: "TradeFlow Platform",
  description: "Regional inventory, order placement, and warehouse fulfillment.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <ConfigureAmplifyClientSide />
        {children}
        <ChatBot />
      </body>
    </html>
  );
}
