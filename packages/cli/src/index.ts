#!/usr/bin/env node

/**
 * Simplr CLI
 * Command-line interface for Simplr compiler
 */

import * as process from 'process';

import { buildCommand } from './commands/build';
import { validateCommand } from './commands/validate';
import { reverseCommand } from './commands/reverse';

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    printHelp();
    process.exit(0);
  }

  const command = args[0];

  try {
    switch (command) {
      case 'build':
        await handleBuild(args.slice(1));
        break;
      case 'validate':
        await handleValidate(args.slice(1));
        break;
      case 'reverse':
        await handleReverse(args.slice(1));
        break;
      case '--help':
      case '-h':
      case 'help':
        printHelp();
        break;
      default:
        console.error(`Unknown command: ${command}`);
        printHelp();
        process.exit(1);
    }
  } catch (error) {
    if (error instanceof Error) {
      console.error('Error:', error.message);
    } else {
      console.error('Error:', error);
    }
    process.exit(1);
  }
}

function handleBuild(args: string[]) {
  const options: { target?: 'react' | 'angular'; input?: string; output?: string } = {};
  
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--target' && i + 1 < args.length) {
      const target = args[i + 1];
      if (target === 'react' || target === 'angular') {
        options.target = target;
      } else {
        console.error(`Invalid target: ${target}. Use 'react' or 'angular'`);
        process.exit(1);
      }
      i++;
    } else if (args[i] === '--input' && i + 1 < args.length) {
      options.input = args[i + 1];
      i++;
    } else if (args[i] === '--output' && i + 1 < args.length) {
      options.output = args[i + 1];
      i++;
    }
  }
  
  return buildCommand(options);
}

function handleValidate(args: string[]) {
  const options: { input?: string } = {};
  
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--input' && i + 1 < args.length) {
      options.input = args[i + 1];
      i++;
    }
  }
  
  return validateCommand(options);
}

function handleReverse(args: string[]) {
  if (args.length === 0) {
    console.error('Error: reverse command requires a file path');
    console.error('Usage: simplr reverse <path>');
    process.exit(1);
  }
  
  const options: { input: string; output?: string } = {
    input: args[0]
  };
  
  for (let i = 1; i < args.length; i++) {
    if (args[i] === '--output' && i + 1 < args.length) {
      options.output = args[i + 1];
      i++;
    }
  }
  
  return reverseCommand(options);
}

function printHelp() {
  console.log(`
Simplr - Declarative UI Language for Frontend

Usage:
  simplr <command> [options]

Commands:
  build              Compile .simplr files to target framework
  validate           Validate .simplr files without compiling
  reverse <path>     Convert React/Angular code back to Simplr

Options:
  build:
    --target <react|angular>    Target framework (default: react)
    --input <path>              Input directory (default: current directory)
    --output <path>             Output directory (default: ./dist)

  validate:
    --input <path>              Input directory (default: current directory)

  reverse:
    --output <path>             Output directory (default: same as input)

Examples:
  simplr build
  simplr build --target react
  simplr build --target angular --output ./generated
  simplr validate
  simplr reverse ./MyComponent.tsx
`);
}

main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
