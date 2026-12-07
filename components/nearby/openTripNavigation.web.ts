export async function openTripNavigation(url: string): Promise<void> {
  // Keep the planner open for subsequent sections and preserve session-only home.
  window.open(url, '_blank', 'noopener,noreferrer');
}
