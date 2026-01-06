# Simplr Language Specification

## Overview

Simplr is a declarative language for defining UI components. Each component is defined in a `.simplr` file.

## File Structure

One component per file. The file name should match the component name.

## Component Declaration

```
component ComponentName {
  // component body
}
```

## Blocks

### Props Block

Declares component props with types:

```
props {
  name: string
  age: number
  isActive: boolean
}
```

Props are:
- Typed (string, number, boolean, or custom type)
- Readonly (cannot be modified in the component)
- Required by default

### State Block

Declares component state with initial values:

```
state {
  count = 0
  message = "Hello"
  isOpen = false
}
```

State types are inferred from initial values.

### Events Block

Declares events that the component can emit:

```
events {
  click
  change
  submit
}
```

### Event Handlers

Defines handlers for declared events:

```
on click {
  // handler body
  emit click
}
```

### View Block

Defines the component's template:

```
view {
  <div>
    <h1>{title}</h1>
    <p>{content}</p>
  </div>
}
```

### Style Block

Defines component-level styles:

```
style {
  color: blue
  padding: 10px
  margin: 5px
}
```

### Effect Block

Defines lifecycle effects:

```
effect mount
effect unmount
effect update [dep1, dep2]
```

## View Syntax

### Elements

```
<tagName attribute="value">
  content
</tagName>
```

### Self-closing Tags

```
<img src="image.jpg" />
```

### Attributes

- Use double quotes for values
- Reference props/state with `{variableName}`
- `class` attribute (not `className`)
- Event handlers: `onClick="handleEvent"`

### Conditional Rendering

```
when {condition} {
  <div>Content</div>
}
```

### Text Interpolation

```
<p>Hello, {userName}!</p>
```

### Inline Styles

```
<div style="color: red; padding: 10px">
  Content
</div>
```

## Expression Syntax

Conditional expressions support:
- Variables: `{variableName}`
- Literals: `true`, `false`, `"string"`, `123`
- Operators: `===`, `!==`, `==`, `!=`, `>`, `<`, `>=`, `<=`, `&&`, `||`
- Parentheses: `(condition1 && condition2)`

## Style Properties

Allowed CSS properties (whitelist):
- `color`, `background-color`, `background`
- `width`, `height`
- `margin`, `margin-top`, `margin-right`, `margin-bottom`, `margin-left`
- `padding`, `padding-top`, `padding-right`, `padding-bottom`, `padding-left`
- `border`, `border-radius`
- `display`, `flex`, `flex-direction`, `justify-content`, `align-items`
- `font-size`, `font-weight`, `text-align`
- `opacity`, `cursor`

## Limitations (v1)

- No functions or loops
- No complex expressions
- Limited style properties
- No imports or modules
- No nested components in view
- One component per file
