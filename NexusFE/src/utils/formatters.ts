/**
 * Format date to relative time (e.g., "2 hours ago", "Yesterday")
 */
export function formatRelativeTime(date: string | Date): string {
  const targetDate = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - targetDate.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;

  // Older messages: show date
  return targetDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: targetDate.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}

/**
 * Format time for message display (e.g., "2:30 PM")
 */
export function formatMessageTime(date: string | Date): string {
  const targetDate = typeof date === 'string' ? new Date(date) : date;

  return targetDate.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Format date and time together
 */
export function formatDateTime(date: string | Date): string {
  const targetDate = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const isToday =
    targetDate.getDate() === now.getDate() &&
    targetDate.getMonth() === now.getMonth() &&
    targetDate.getFullYear() === now.getFullYear();

  if (isToday) {
    return targetDate.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  }

  return targetDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Format last seen time
 */
export function formatLastSeen(date: string | Date | null | undefined): string {
  if (!date) return 'Offline';

  const targetDate = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffMins = Math.floor((now.getTime() - targetDate.getTime()) / 60000);
  const diffHours = Math.floor((now.getTime() - targetDate.getTime()) / 3600000);
  const diffDays = Math.floor((now.getTime() - targetDate.getTime()) / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';

  return `${diffDays}d ago`;
}

/**
 * Truncate text to a certain length
 */
export function truncateText(text: string, maxLength: number = 50): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

/**
 * Format message preview (first 50 chars of last message)
 */
export function formatMessagePreview(text: string): string {
  return truncateText(text, 50);
}
