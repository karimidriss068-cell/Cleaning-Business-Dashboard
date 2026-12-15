"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import { defaultTheme } from "@/config/brand";

/** Light/dark via a class on <html>. Until the member picks, the brand default applies (light: Crimson & Cream); "system" follows the device. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme={defaultTheme} enableSystem disableTransitionOnChange>
      {children}
    </NextThemesProvider>
  );
}
