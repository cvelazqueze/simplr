/**
 * Validator for Simplr components
 * Validates structure, types, and usage with human-readable errors
 */

import { Component, Prop, State, Event, EventHandler, ViewElement, StyleBlock } from '../model';
import { ValidationError } from '../errors';

// Whitelist of allowed CSS properties
const ALLOWED_STYLE_PROPERTIES = new Set([
  'color', 'background-color', 'background', 'width', 'height',
  'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'border', 'border-radius', 'display', 'flex', 'flex-direction',
  'justify-content', 'align-items', 'font-size', 'font-weight',
  'text-align', 'opacity', 'cursor'
]);

export class Validator {
  validate(component: Component): void {
    this.validateComponentStructure(component);
    this.validateProps(component);
    this.validateState(component);
    this.validateEvents(component);
    this.validateEventHandlers(component);
    this.validateView(component);
    this.validateStyles(component);
  }

  private validateComponentStructure(component: Component): void {
    if (!component.name) {
      throw new ValidationError(
        'Component must have a name',
        component.position,
        'Add: component MyComponent { ... }'
      );
    }

    if (component.view.length === 0) {
      throw new ValidationError(
        'Component must have a view block',
        component.position,
        'Add a view { ... } block with at least one element'
      );
    }
  }

  private validateProps(component: Component): void {
    const propNames = new Set<string>();
    
    for (const prop of component.props) {
      if (propNames.has(prop.name)) {
        throw new ValidationError(
          `Duplicate prop: ${prop.name}`,
          prop.position,
          `Remove the duplicate prop declaration`
        );
      }
      propNames.add(prop.name);

      if (!this.isValidType(prop.type)) {
        throw new ValidationError(
          `Invalid prop type: ${prop.type}`,
          prop.position,
          'Use: string, number, boolean, or a custom type'
        );
      }
    }
  }

  private validateState(component: Component): void {
    const stateNames = new Set<string>();
    
    for (const state of component.state) {
      if (stateNames.has(state.name)) {
        throw new ValidationError(
          `Duplicate state: ${state.name}`,
          state.position,
          'Remove the duplicate state declaration'
        );
      }
      stateNames.add(state.name);

      // Infer type from initial value
      state.inferredType = this.inferType(state.initialValue);
    }
  }

  private validateEvents(component: Component): void {
    const eventNames = new Set<string>();
    
    for (const event of component.events) {
      if (eventNames.has(event.name)) {
        throw new ValidationError(
          `Duplicate event: ${event.name}`,
          event.position,
          'Remove the duplicate event declaration'
        );
      }
      eventNames.add(event.name);
    }
  }

  private validateEventHandlers(component: Component): void {
    const declaredEvents = new Set(component.events.map(e => e.name));
    
    for (const handler of component.eventHandlers) {
      if (!declaredEvents.has(handler.eventName)) {
        throw new ValidationError(
          `Event handler for undeclared event: ${handler.eventName}`,
          handler.position,
          `Declare the event in the events { ... } block first`
        );
      }
    }
  }

  private validateView(component: Component): void {
    const propNames = new Set(component.props.map(p => p.name));
    const stateNames = new Set(component.state.map(s => s.name));

    this.validateViewElements(component.view, propNames, stateNames, component);
  }

  private validateViewElements(
    elements: ViewElement[],
    propNames: Set<string>,
    stateNames: Set<string>,
    component: Component
  ): void {
    for (const element of elements) {
      // Validate conditional expressions
      if (element.conditional) {
        this.validateExpression(
          element.conditional.expression,
          propNames,
          stateNames,
          element.conditional.position
        );
      }

      // Validate attributes (check for prop/state references)
      for (const [attrName, attrValue] of element.attributes) {
        if (attrValue.includes('{')) {
          // Extract references from {propName} or {stateName}
          const refs = this.extractReferences(attrValue);
          for (const ref of refs) {
            if (!propNames.has(ref) && !stateNames.has(ref)) {
              throw new ValidationError(
                `Unknown reference: ${ref} in attribute ${attrName}`,
                element.position,
                `Use a declared prop or state variable`
              );
            }
          }
        }
      }

      // Validate text content
      if (element.textContent) {
        const refs = this.extractReferences(element.textContent);
        for (const ref of refs) {
          if (!propNames.has(ref) && !stateNames.has(ref)) {
            throw new ValidationError(
              `Unknown reference: ${ref} in text content`,
              element.position,
              `Use a declared prop or state variable`
            );
          }
        }
      }

      // Recursively validate children
      if (element.children.length > 0) {
        this.validateViewElements(element.children, propNames, stateNames, component);
      }
    }
  }

  private validateStyles(component: Component): void {
    if (component.styles) {
      this.validateStyleBlock(component.styles);
    }

    // Validate inline styles in view elements
    this.validateElementStyles(component.view);
  }

  private validateElementStyles(elements: ViewElement[]): void {
    for (const element of elements) {
      if (element.style) {
        this.validateStyleBlock(element.style);
      }
      if (element.children.length > 0) {
        this.validateElementStyles(element.children);
      }
    }
  }

  private validateStyleBlock(style: StyleBlock): void {
    for (const [property, value] of style.properties) {
      if (!ALLOWED_STYLE_PROPERTIES.has(property)) {
        throw new ValidationError(
          `Disallowed style property: ${property}`,
          style.position,
          `Use one of the allowed properties: ${Array.from(ALLOWED_STYLE_PROPERTIES).join(', ')}`
        );
      }

      if (!value || value.trim() === '') {
        throw new ValidationError(
          `Empty value for style property: ${property}`,
          style.position,
          'Provide a valid CSS value'
        );
      }
    }
  }

  private validateExpression(
    expression: string,
    propNames: Set<string>,
    stateNames: Set<string>,
    position: { line: number; column: number }
  ): void {
    // Simple expression validation - only allow basic operators and references
    const allowedOperators = ['===', '!==', '==', '!=', '>', '<', '>=', '<=', '&&', '||'];
    const tokens = expression.split(/\s+/);
    
    for (const token of tokens) {
      // Skip operators and literals
      if (allowedOperators.includes(token)) continue;
      if (this.isLiteral(token)) continue;
      
      // Must be a reference
      const cleanToken = token.replace(/[()]/g, '');
      if (!propNames.has(cleanToken) && !stateNames.has(cleanToken)) {
        throw new ValidationError(
          `Unknown reference in expression: ${cleanToken}`,
          position,
          'Use a declared prop or state variable'
        );
      }
    }
  }

  private extractReferences(text: string): string[] {
    const refs: string[] = [];
    const regex = /\{(\w+)\}/g;
    let match;
    while ((match = regex.exec(text)) !== null) {
      refs.push(match[1]);
    }
    return refs;
  }

  private isLiteral(value: string): boolean {
    // Check if it's a number, string, or boolean
    if (/^-?\d+$/.test(value)) return true; // number
    if (/^["'].*["']$/.test(value)) return true; // string
    if (value === 'true' || value === 'false') return true; // boolean
    return false;
  }

  private isValidType(type: string): boolean {
    const validTypes = ['string', 'number', 'boolean'];
    return validTypes.includes(type) || /^[A-Z]\w*$/.test(type); // Custom type
  }

  private inferType(value: string): string {
    // Remove quotes if present
    const cleanValue = value.replace(/^["']|["']$/g, '');
    
    if (cleanValue === 'true' || cleanValue === 'false') {
      return 'boolean';
    }
    if (/^-?\d+$/.test(cleanValue)) {
      return 'number';
    }
    if (/^["'].*["']$/.test(value)) {
      return 'string';
    }
    // Default to string for unknown types
    return 'string';
  }
}
