import { cookies } from "next/headers";
import { PANEL_THEME_COOKIE, type PanelTheme } from "./panel-theme-shared";

export type { PanelTheme };

/** The staff-panel theme chosen by this browser (server only). Light unless the user picked dark. */
export async function getPanelTheme(): Promise<PanelTheme> {
  const value = (await cookies()).get(PANEL_THEME_COOKIE)?.value;
  return value === "dark" ? "dark" : "light";
}
