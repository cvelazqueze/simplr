/**
 * Reverse command for Simplr
 * Converts React/Angular code back to Simplr
 */

import * as fs from 'fs';
import * as path from 'path';
import { ReactReverse } from '@simplr/reverse';

export interface ReverseOptions {
  input: string;
  output?: string;
}

export async function reverseCommand(options: ReverseOptions): Promise<void> {
  if (!options.input) {
    console.error('Error: input path is required');
    console.error('Usage: simplr reverse <path>');
    process.exit(1);
  }

  const inputPath = options.input;
  const outputPath = options.output || path.dirname(inputPath);

  console.log(`Reversing ${inputPath} to Simplr...`);

  if (!fs.existsSync(inputPath)) {
    console.error(`Error: File not found: ${inputPath}`);
    process.exit(1);
  }

  try {
    const content = fs.readFileSync(inputPath, 'utf-8');
    
    // Detect framework by file extension or content
    if (inputPath.endsWith('.tsx') || inputPath.endsWith('.jsx')) {
      const reverse = new ReactReverse();
      const simplrCode = reverse.reverse(content);
      
      const outputFile = path.join(outputPath, path.basename(inputPath, path.extname(inputPath)) + '.simplr');
      fs.writeFileSync(outputFile, simplrCode, 'utf-8');
      console.log(`✓ Generated ${outputFile}`);
    } else {
      console.error('Error: Unsupported file type. Currently only React (.tsx, .jsx) is supported.');
      process.exit(1);
    }
  } catch (error) {
    if (error instanceof Error) {
      console.error(`Error:`, error.message);
    } else {
      console.error(`Error:`, error);
    }
    process.exit(1);
  }
}
