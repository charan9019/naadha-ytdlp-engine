"use client";
import { useLayoutEffect } from "react";
import { startThemeEngine } from "./store";

/** Starts the theme engine on the client. Renders nothing. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useLayoutEffect(() => {
    startThemeEngine();
  }, []);
  return <>{children}</>;
}
