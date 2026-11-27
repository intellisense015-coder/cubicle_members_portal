const DEFAULT_MESSAGE = "Something went wrong. Please try again.";

/**
 * Convert internal/provider errors into safe messages that are appropriate for
 * members. Never return the original error text: it can contain provider,
 * database, configuration, or infrastructure details.
 */
export function getUserError(error: unknown, fallback = DEFAULT_MESSAGE): string {
  const message = error instanceof Error ? error.message.toLowerCase() : "";

  if (message.includes("invalid login") || message.includes("invalid credentials") || message.includes("unable to sign in")) {
    return "We couldn't sign you in. Check your email and password and try again.";
  }

  if (message.includes("not enabled for the member portal")) {
    return "This account is not enabled for the member portal.";
  }

  if (message.includes("not enabled for the admin workspace")) {
    return "This account is not enabled for the admin workspace.";
  }

  if (message.includes("supabase is not configured") || message.includes("not configured")) {
    return "The portal is temporarily unavailable. Please try again later.";
  }

  if (message.includes("already booked") || message.includes("already reserved") || message.includes("overlap") || message.includes("selected time")) {
    return "That time is no longer available. Please choose another time.";
  }

  if (message.includes("session") && (message.includes("expired") || message.includes("not authenticated"))) {
    return "Your session has expired. Please sign in again.";
  }

  return fallback;
}

/** Keep diagnostics in development without exposing them in the UI. */
export function reportClientError(context: string, error: unknown): void {
  if (process.env.NODE_ENV !== "production") {
    console.error(`[${context}]`, error);
  }
}
