import { Inter, JetBrains_Mono, Press_Start_2P, Space_Grotesk } from "next/font/google";

export const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

export const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-body",
  display: "swap",
});

export const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const pressStart2P = Press_Start_2P({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-pixel",
  display: "swap",
});

export const fonts = {
  display: spaceGrotesk.className,
  body: inter.className,
  mono: jetBrainsMono.className,
  pixel: pressStart2P.className,
};

export const fontVariables = {
  display: spaceGrotesk.variable,
  body: inter.variable,
  mono: jetBrainsMono.variable,
  pixel: pressStart2P.variable,
};
