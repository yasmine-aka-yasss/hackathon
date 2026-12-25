import { DotGothic16, Press_Start_2P, Silkscreen, VT323 } from "next/font/google";

export const silkscreen = Silkscreen({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-display",
  display: "swap",
});

export const vt323 = VT323({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-body",
  display: "swap",
});

export const dotGothic16 = DotGothic16({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-jp",
  display: "swap",
});

export const pressStart2P = Press_Start_2P({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-pixel",
  display: "swap",
});

export const fonts = {
  display: silkscreen.className,
  body: vt323.className,
  mono: vt323.className,
  pixel: pressStart2P.className,
  jp: dotGothic16.className,
};

export const fontVariables = {
  display: silkscreen.variable,
  body: vt323.variable,
  mono: vt323.variable,
  pixel: pressStart2P.variable,
  jp: dotGothic16.variable,
};