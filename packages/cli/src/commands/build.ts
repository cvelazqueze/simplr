/**
 * Build command for Simplr
 * Compiles .simplr files to target framework code
 */

import * as fs from 'fs';
import * as path from 'path';
import { Parser } from '@simplr/core';
import { Validator } from '@simplr/core';
import { ReactCompiler } from '@simplr/compiler';
import { AngularCompiler } from '@simplr/compiler';

export interface BuildOptions {
  target?: 'react' | 'angular';
  input?: string;
  output?: string;
}

export async function buildCommand(options: BuildOptions = {}): Promise<void> {
  const target = options.target || 'react';
  const inputPath = options.input || process.cwd();
  const outputPath = options.output || path.join(inputPath, 'dist');

  console.log(`Building Simplr components (target: ${target})...`);

  // Find all .simplr files
  const simplrFiles = findSimplrFiles(inputPath);
  
  if (simplrFiles.length === 0) {
    console.error('No .simplr files found');
    process.exit(1);
  }

  // Ensure output directory exists
  if (!fs.existsSync(outputPath)) {
    fs.mkdirSync(outputPath, { recursive: true });
  }

  // Process each file
  for (const file of simplrFiles) {
    try {
      const content = fs.readFileSync(file, 'utf-8');
      const parser = new Parser();
      const component = parser.parse(content);
      
      const validator = new Validator();
      validator.validate(component);

      if (target === 'react') {
        const compiler = new ReactCompiler();
        const code = compiler.compile(component);
        const outputFile = path.join(outputPath, `${component.name}.tsx`);
        fs.writeFileSync(outputFile, code, 'utf-8');
        console.log(`✓ Compiled ${path.basename(file)} -> ${outputFile}`);
      } else if (target === 'angular') {
        const compiler = new AngularCompiler();
        const result = compiler.compile(component);
        
        const baseName = component.name.toLowerCase();
        const componentFile = path.join(outputPath, `${baseName}.component.ts`);
        const templateFile = path.join(outputPath, `${baseName}.component.html`);
        
        fs.writeFileSync(componentFile, result.component, 'utf-8');
        fs.writeFileSync(templateFile, result.template, 'utf-8');
        
        if (result.styles) {
          const stylesFile = path.join(outputPath, `${baseName}.component.css`);
          fs.writeFileSync(stylesFile, result.styles, 'utf-8');
        }
        
        console.log(`✓ Compiled ${path.basename(file)} -> ${componentFile}, ${templateFile}`);
      }
    } catch (error) {
      if (error instanceof Error) {
        console.error(`Error compiling ${file}:`, error.message);
      } else {
        console.error(`Error compiling ${file}:`, error);
      }
      process.exit(1);
    }
  }

  console.log(`\nBuild complete! Generated ${simplrFiles.length} component(s).`);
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
