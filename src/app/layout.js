import {
  Bricolage_Grotesque,
  Instrument_Serif,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
  Space_Grotesk,
} from "next/font/google";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-digital",
  subsets: ["latin"],
  weight: ["500", "700"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-button",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata = {
  title: "KAIA — Cold-Pressed Fruit, Coconut Water & Chilled Juice Tins",
  description:
    "Single-origin cold-pressed Watermelon Coconut, Coconut Lime, Extra Coconut Water, Strawberry Lime, All Lime, and Health ABC Lime in 250ml chilled aluminum tins.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${bricolage.variable} ${instrumentSerif.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} ${spaceGrotesk.variable} font-sans antialiased bg-[#F8F8F0] text-[#463721] selection:bg-[#F4C430] selection:text-[#2B2113]`}
      >
        {children}
      </body>
    </html>
  );
}
