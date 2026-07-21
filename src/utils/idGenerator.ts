/**
 * NØIRSON System - Official ID Generator Utility
 * Generates IDs following the pattern: XXX-2026-YYYY
 */

function getRandomSeq(): number {
  return Math.floor(Math.random() * 9999) + 1;
}

/**
 * Generates a Client ID (CLI-2026-XXXX)
 */
export function generateClientId(seq?: number): string {
  const finalSeq = seq !== undefined ? seq : getRandomSeq();
  return `CLI-2026-${String(finalSeq).padStart(4, '0')}`;
}

/**
 * Generates an Order ID (OS - XXXX)
 */
export function generateOrderId(seq?: number): string {
  const finalSeq = seq !== undefined ? seq : getRandomSeq();
  return `OS - ${String(finalSeq).padStart(4, '0')}`;
}

/**
 * Generates a Project ID (PRJ-2026-XXXX)
 */
export function generateProjectId(seq?: number): string {
  const finalSeq = seq !== undefined ? seq : getRandomSeq();
  return `PRJ-2026-${String(finalSeq).padStart(4, '0')}`;
}

/**
 * Generates a File ID (FILE-2026-XXXX)
 */
export function generateFileId(seq?: number): string {
  const finalSeq = seq !== undefined ? seq : getRandomSeq();
  return `FILE-2026-${String(finalSeq).padStart(4, '0')}`;
}

/**
 * Generates a Message ID (MSG-2026-XXXX)
 */
export function generateMessageId(seq?: number): string {
  const finalSeq = seq !== undefined ? seq : getRandomSeq();
  return `MSG-2026-${String(finalSeq).padStart(4, '0')}`;
}

/**
 * Formats any Order ID style to strictly 'OS - XXXX'
 */
export function formatOrderId(id: string): string {
  if (!id) return '';
  // Clean up any double-prefixes, spaces, # symbols, etc.
  let cleaned = id.replace(/#/g, '').trim();
  
  // Try to find a 4-digit number at the end of the string
  const digitsMatch = cleaned.match(/\d{4}$/);
  if (digitsMatch) {
    return `OS - ${digitsMatch[0]}`;
  }
  
  // Fallback to searching for any sequence of 4 digits
  const anyDigitsMatch = cleaned.match(/\d{4}/);
  if (anyDigitsMatch) {
    return `OS - ${anyDigitsMatch[0]}`;
  }
  
  return cleaned;
}

