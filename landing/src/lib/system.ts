import { useSyncExternalStore } from "react"

export const SYSTEMS = { mac: "macOS", windows: "Windows" } as const
export type System = keyof typeof SYSTEMS

/** What the visitor's computer runs, if the app runs there. An iPad calls itself a Mac, but a Mac has no touch screen. */
export function systemOf(userAgent: string, touches: number): System | null {
  if (/Windows NT/.test(userAgent)) return "windows"
  return /Macintosh/.test(userAgent) && touches < 2 ? "mac" : null
}
export const HERE = systemOf(navigator.userAgent, navigator.maxTouchPoints)

let chosen: System = HERE ?? "mac"
const listeners = new Set<() => void>()
/** Whose instructions and code are shown, the same all over the site: of this computer, until another one is chosen. */
export const useSystem = () => useSyncExternalStore(listen, () => chosen)
export function chooseSystem(system: System) {
  chosen = system
  listeners.forEach((changed) => changed())
}
function listen(changed: () => void) {
  listeners.add(changed)
  return () => void listeners.delete(changed)
}

/** An app is known by its bundle id on macOS, and by the name of its file, in small letters, on Windows. What there is only on a Mac has a neighbour here. */
export const APPS: Readonly<Record<string, string>> = {
  "com.microsoft.VSCode": "code.exe",
  "com.apple.dt.Xcode": "devenv.exe",
  "dev.zed.Zed": "zed.exe",
  "us.zoom.xos": "zoom.exe",
  "com.microsoft.teams2": "ms-teams.exe",
  "com.spotify.client": "spotify.exe",
  "com.apple.Safari": "msedge.exe",
}
/** Code written for macOS, as it has to be on this system. */
export const codeFor = (system: System, code: string) => (system === "mac" ? code : Object.entries(APPS).reduce((text, [mac, windows]) => text.replaceAll(`"${mac}"`, `"${windows}"`), code))
