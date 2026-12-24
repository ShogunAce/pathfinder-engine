/**
 * Three events only: page_view, pillar_opened, pick_copied. No cookies, no ids, no text a person typed.
 * Nothing is sent until VITE_ANALYTICS_URL is set. Do Not Track is respected.
 */
type Event = "page_view" | "pillar_opened" | "pick_copied";
const url = import.meta.env.VITE_ANALYTICS_URL as string | undefined;
export function track(event: Event, problem?: string) {
  if (!url || navigator.doNotTrack === "1") return;
  try { navigator.sendBeacon(url, JSON.stringify({ event, problem })); } catch { /* counting is never worth an error */ }
}
