/**
 * Validate command for Simplr
 * Validates .simplr files without compiling
 */

import * as fs from 'fs';
import * as path from 'path';
import { Parser } from '@simplr/core';
import { Validator } from '@simplr/core';

export interface ValidateOptions {
  input?: string;
}

export async function validateCommand(options: ValidateOptions = {}): Promise<void> {
  const inputPath = options.input || process.cwd();

  console.log('Validating Simplr components...');

  // Find all .simplr files
  const simplrFiles = findSimplrFiles(inputPath);
  
  if (simplrFiles.length === 0) {
    console.error('No .simplr files found');
    process.exit(1);
  }

  let hasErrors = false;

  // Process each file
  for (const file of simplrFiles) {
    try {
      const content = fs.readFileSync(file, 'utf-8');
      const parser = new Parser();
      const component = parser.parse(content);
      
      const validator = new Validator();
      validator.validate(component);

      console.log(`✓ ${path.basename(file)} is valid`);
    } catch (error) {
      hasErrors = true;
      if (error instanceof Error) {
        console.error(`✗ ${path.basename(file)}:`, error.message);
      } else {
        console.error(`✗ ${path.basename(file)}:`, error);
      }
    }
  }

  if (hasErrors) {
    console.error('\nValidation failed');
    process.exit(1);
  } else {
    console.log(`\nAll ${simplrFiles.length} component(s) are valid!`);
  }
}

function findSimplrFiles(dir: string): string[] {
  const files: string[] = [];
  
  function walk(currentPath: string) {
    const entries = fs.readdirSync(currentPath, { withFileTypes: true });
    
    for (const entry of entries) {
      const fullPath = path.join(currentPath, entry.name);
      
      if (entry.isDirectory() && entry.name !== 'node_modules' && entry.name !== 'dist') {
        walk(fullPath);
      } else if (entry.isFile() && entry.name.endsWith('.simplr')) {
        files.push(fullPath);
      }
    }
  }
  
  walk(dir);
  return files;
}
