/**
 * Truncates a 42-character Ethereum address to "0xAbCd...1234" format.
 * Returns the first 6 characters + "..." + last 4 characters.
 *
 * @param {string} address - A 42-char Ethereum address (e.g. "0x1234...abcd")
 * @returns {string} Truncated address string
 */
export function truncateAddress(address) {
  return address.slice(0, 6) + '...' + address.slice(-4);
}

/**
 * Formats a Unix timestamp (in seconds) into a human-readable date string.
 * Output format: "Jan 15, 2025 14:32"
 *
 * @param {number} unixSeconds - Unix timestamp in seconds
 * @returns {string} Human-readable date string
 */
export function formatTimestamp(unixSeconds) {
  const date = new Date(unixSeconds * 1000);
  const options = { year: 'numeric', month: 'short', day: 'numeric' };
  const datePart = date.toLocaleDateString('en-US', options);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${datePart} ${hours}:${minutes}`;
}
