/** Stops contact details before they are sent. People agree to work together inside Skool, not here. */
export function contactProblem(text: string): string | null {
  if (/[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(text)) return "Take out the email address.";
  if (/(https?:\/\/|www\.)|\b[a-z0-9-]+\.(com|net|org|io|gg|me|co|app)\b/i.test(text)) return "Take out the web link.";
  if (/(?:\d[\s().-]{0,2}){9,}/.test(text)) return "Take out the phone number.";
  if (/(^|\s)@[a-z0-9_.]{3,}/i.test(text)) return "Take out the social media handle.";
  return null;
}
