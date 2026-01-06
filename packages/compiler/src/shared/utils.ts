/**
 * Shared utilities for code generation
 */

import { ViewElement, StyleBlock } from '@simplr/core';

export function escapeString(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
}

export function camelToKebab(str: string): string {
  return str.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

export function generateStyleObject(style: StyleBlock): string {
  const entries: string[] = [];
  for (const [key, value] of style.properties) {
    const camelKey = key.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
    entries.push(`  ${camelKey}: "${escapeString(value)}"`);
  }
  return `{\n${entries.join(',\n')}\n}`;
}

export function generateInlineStyle(style: StyleBlock): string {
  const entries: string[] = [];
  for (const [key, value] of style.properties) {
    entries.push(`${key}: ${escapeString(value)}`);
  }
  return entries.join('; ');
}

export function interpolateReferences(text: string): string {
  // Convert {propName} to {propName} for JSX or {{propName}} for Angular
  return text.replace(/\{(\w+)\}/g, '{$1}');
}

export function toPascalCase(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
