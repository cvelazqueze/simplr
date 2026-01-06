# Simplr

**Simplr** is a declarative UI language for frontend development. It simplifies React and Angular development, especially for backend developers with little frontend experience.

## What Simplr Is

- ✅ A **compiler** that generates clean TypeScript code
- ✅ A **declarative language** for defining UI components
- ✅ **Framework-agnostic** - generates React or Angular code
- ✅ **No runtime dependencies** - generated code is pure TypeScript
- ✅ **Editable output** - generated code can be modified without Simplr

## What Simplr Is NOT

- ❌ **Not a framework** - Simplr generates code, it doesn't run it
- ❌ **Not a runtime** - no Simplr code executes in the browser
- ❌ **Not a replacement** for React or Angular - it generates them
- ❌ **Not a template engine** - it's a full programming language
- ❌ **Not magic** - generated code is readable and maintainable

## Philosophy

Simplr follows these core principles:

1. **Simplicity** - Keep everything explicit and readable
2. **Clarity** - Prefer clarity over cleverness
3. **Maintainability** - Generated code must be editable
4. **No magic** - Everything should be understandable
5. **Human-readable errors** - Errors must be helpful

## Installation

```bash
pnpm install
pnpm build
```

## Usage

### Build Components

```bash
# Build to React (default)
simplr build

# Build to Angular
simplr build --target angular

# Specify input/output directories
simplr build --input ./src --output ./dist
```

### Validate Components

```bash
simplr validate
```

### Reverse Engineering

```bash
# Convert React component back to Simplr
simplr reverse ./MyComponent.tsx
```

## Language Syntax

### Basic Component

```simplr
component Counter {
  props {
    initialValue: number
  }
  
  state {
    count = 0
  }
  
  view {
    <div>
      <p>Count: {count}</p>
      <button onClick="handleIncrement">Increment</button>
    </div>
  }
}
```

### With Events

```simplr
component Button {
  events {
    click
  }
  
  on click {
    emit click
  }
  
  view {
    <button onClick="handleClick">Click me</button>
  }
}
```

### Conditional Rendering

```simplr
component UserProfile {
  props {
    user: User
  }
  
  view {
    when {user} {
      <div>
        <h1>{user.name}</h1>
      </div>
    }
  }
}
```

### Styling

```simplr
component StyledButton {
  style {
    background-color: blue
    color: white
    padding: 10px
    border-radius: 5px
  }
  
  view {
    <button>Click me</button>
  }
}
```

### Effects

```simplr
component DataFetcher {
  effect mount
  
  effect update [prop1, prop2]
  
  effect unmount
  
  view {
    <div>Content</div>
  }
}
```

## Supported Features (v1)

- ✅ Component definition
- ✅ Typed props (readonly)
- ✅ State (typed by inference)
- ✅ View templates
- ✅ Event declaration and emission
- ✅ Event handlers
- ✅ Conditional rendering (`when`)
- ✅ Scoped styling
- ✅ Lifecycle effects (mount, unmount, update)

## Project Structure

```
simplr/
├─ packages/
│  ├─ core/          # Parser, validator, model
│  ├─ compiler/      # React and Angular compilers
│  ├─ cli/           # Command-line interface
│  └─ reverse/       # Reverse compilation
├─ examples/         # Example Simplr components
├─ docs/             # Documentation
└─ RFC/              # Design documents
```

## Development

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build

# Run CLI
pnpm --filter @simplr/cli build
node packages/cli/dist/index.js build
```

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines.

## License

[To be determined]
