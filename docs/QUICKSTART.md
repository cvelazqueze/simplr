# Quick Start Guide

## Installation

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build
```

## Your First Simplr Component

Create a file `HelloWorld.simplr`:

```simplr
component HelloWorld {
  props {
    name: string
  }
  
  view {
    <div>
      <h1>Hello, {name}!</h1>
    </div>
  }
}
```

## Compile to React

```bash
# From the project root
cd packages/cli
pnpm build
node dist/index.js build --input ../../examples --output ../../dist
```

## Compile to Angular

```bash
node dist/index.js build --target angular --input ../../examples --output ../../dist
```

## Validate Components

```bash
node dist/index.js validate --input ../../examples
```

## Project Structure

```
simplr/
├─ packages/
│  ├─ core/          # Core parsing and validation
│  ├─ compiler/      # React and Angular compilers
│  ├─ cli/           # Command-line interface
│  └─ reverse/       # Reverse compilation
├─ examples/         # Example .simplr files
└─ docs/            # Documentation
```

## Next Steps

- Read [LANGUAGE.md](./LANGUAGE.md) for full syntax reference
- Check [examples/](../examples/) for more examples
- See [ARCHITECTURE.md](./ARCHITECTURE.md) for implementation details
