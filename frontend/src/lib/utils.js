import { clsx } from "clsx";
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// Turns a backend error into readable text. FastAPI returns `detail` either as
// a string or, for validation errors (422), as a list of {msg, loc, ...} objects.
export function apiErrorMessage(error, fallback = "Errore") {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((d) => d?.msg || String(d)).join(", ");
  }
  return fallback;
}
