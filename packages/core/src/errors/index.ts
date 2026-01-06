/**
 * Error handling for Simplr compiler
 * All errors must be human-readable with suggestions
 */

import { Position } from '../model';

export class SimplrError extends Error {
  constructor(
    message: string,
    public position: Position,
    public suggestion?: string
  ) {
    super(message);
    this.name = 'SimplrError';
  }

  toString(): string {
    let msg = `Error at line ${this.position.line}, column ${this.position.column}: ${this.message}`;
    if (this.suggestion) {
      msg += `\nSuggestion: ${this.suggestion}`;
    }
    return msg;
  }
}

export class ParseError extends SimplrError {
  constructor(message: string, position: Position, suggestion?: string) {
    super(message, position, suggestion);
    this.name = 'ParseError';
  }
}

export class ValidationError extends SimplrError {
  constructor(message: string, position: Position, suggestion?: string) {
    super(message, position, suggestion);
    this.name = 'ValidationError';
  }
}

export class CompilationError extends SimplrError {
  constructor(message: string, position: Position, suggestion?: string) {
    super(message, position, suggestion);
    this.name = 'CompilationError';
  }
}
