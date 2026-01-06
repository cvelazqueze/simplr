/**
 * Shared utilities for reverse compilation
 */

export function detectFramework(code: string): 'react' | 'angular' | 'unknown' {
  if (code.includes('@Component') || code.includes('@angular/core')) {
    return 'angular';
  }
  if (code.includes('React') || code.includes('useState') || code.includes('useEffect')) {
    return 'react';
  }
  return 'unknown';
}
