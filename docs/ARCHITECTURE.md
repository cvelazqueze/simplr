# Simplr Architecture

## Overview

Simplr is built as a monorepo with multiple packages, each serving a specific purpose.

## Package Structure

### `@simplr/core`

Core parsing, validation, and model definitions.

- **parser/**: Manual line-based parser for `.simplr` files
- **validator/**: Validates component structure and usage
- **model/**: Intermediate representation (IR) model
- **errors/**: Error handling with human-readable messages

### `@simplr/compiler`

Compiles the IR model to target frameworks.

- **react/**: Generates React TSX code
- **angular/**: Generates Angular component code
- **shared/**: Shared utilities for code generation

### `@simplr/cli`

Command-line interface for Simplr.

- **commands/**: Individual command implementations
  - `build.ts`: Compile `.simplr` files
  - `validate.ts`: Validate without compiling
  - `reverse.ts`: Convert framework code to Simplr

### `@simplr/reverse`

Reverse compilation from framework code to Simplr.

- **react/**: React to Simplr conversion
- **shared/**: Shared utilities

## Compilation Pipeline

```
.simplr file
    ↓
Parser (core)
    ↓
IR Model (core)
    ↓
Validator (core)
    ↓
Compiler (react/angular)
    ↓
Generated TypeScript
```

## Design Decisions

### Manual Parser

- No parser generators (no Babel, no ANTLR)
- Line-based parsing for simplicity
- Clear error messages with line/column numbers

### Intermediate Model

- Neutral representation
- Framework-agnostic
- Easy to extend with new targets

### No Runtime

- Generated code is pure TypeScript
- No Simplr code in browser
- Generated code is editable

### Error Handling

- Human-readable errors
- Suggestions for fixes
- Position tracking (line, column)

## Extension Points

### Adding New Targets

1. Create new compiler in `packages/compiler/src/`
2. Implement `compile(component: Component): string`
3. Add to CLI build command

### Adding Language Features

1. Extend parser in `packages/core/src/parser/`
2. Update IR model in `packages/core/src/model/`
3. Update validators
4. Update all compilers

## Testing Strategy

[To be implemented]

- Unit tests for parser
- Unit tests for validator
- Integration tests for compilers
- End-to-end tests for CLI
