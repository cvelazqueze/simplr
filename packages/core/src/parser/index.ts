/**
 * Manual line-based parser for Simplr language
 * Parses .simplr files into the intermediate model
 */

import { Component, Prop, State, Event, EventHandler, ViewElement, StyleBlock, Effect, Position } from '../model';
import { ParseError } from '../errors';

export class Parser {
  private lines: string[] = [];
  private currentLine = 0;
  private currentColumn = 0;

  parse(content: string): Component {
    this.lines = content.split('\n');
    this.currentLine = 0;
    this.currentColumn = 0;

    const component = this.parseComponent();
    return component;
  }

  private parseComponent(): Component {
    const startPos = this.getPosition();
    
    // Parse component declaration: component MyComponent {
    this.expectKeyword('component');
    const name = this.expectIdentifier();
    this.expectToken('{');
    this.advanceLine();

    const props: Prop[] = [];
    const state: State[] = [];
    const events: Event[] = [];
    const eventHandlers: EventHandler[] = [];
    let view: ViewElement[] = [];
    let styles: StyleBlock | undefined;
    const effects: Effect[] = [];

    // Parse component body
    while (!this.isAtEnd() && !this.checkToken('}')) {
      const keyword = this.peekKeyword();
      
      if (keyword === 'props') {
        props.push(...this.parsePropsBlock());
      } else if (keyword === 'state') {
        state.push(...this.parseStateBlock());
      } else if (keyword === 'events') {
        events.push(...this.parseEventsBlock());
      } else if (keyword === 'view') {
        view = this.parseViewBlock();
      } else if (keyword === 'style') {
        styles = this.parseStyleBlock();
      } else if (keyword === 'effect') {
        effects.push(this.parseEffect());
      } else if (keyword === 'on') {
        eventHandlers.push(this.parseEventHandler());
      } else {
        throw this.error(`Unexpected keyword: ${keyword}. Expected: props, state, events, view, style, effect, or on`);
      }
    }

    this.expectToken('}');
    
    return {
      name,
      props,
      state,
      events,
      eventHandlers,
      view,
      styles,
      effects,
      position: startPos
    };
  }

  private parsePropsBlock(): Prop[] {
    const props: Prop[] = [];
    this.expectKeyword('props');
    this.expectToken('{');
    this.advanceLine();

    while (!this.isAtEnd() && !this.checkToken('}')) {
      const pos = this.getPosition();
      const name = this.expectIdentifier();
      this.expectToken(':');
      const type = this.expectType();
      props.push({ name, type, position: pos });
      this.advanceLine();
    }

    this.expectToken('}');
    this.advanceLine();
    return props;
  }

  private parseStateBlock(): State[] {
    const state: State[] = [];
    this.expectKeyword('state');
    this.expectToken('{');
    this.advanceLine();

    while (!this.isAtEnd() && !this.checkToken('}')) {
      const pos = this.getPosition();
      const name = this.expectIdentifier();
      this.expectToken('=');
      const initialValue = this.expectValue();
      state.push({ name, initialValue, position: pos });
      this.advanceLine();
    }

    this.expectToken('}');
    this.advanceLine();
    return state;
  }

  private parseEventsBlock(): Event[] {
    const events: Event[] = [];
    this.expectKeyword('events');
    this.expectToken('{');
    this.advanceLine();

    while (!this.isAtEnd() && !this.checkToken('}')) {
      const pos = this.getPosition();
      const name = this.expectIdentifier();
      events.push({ name, position: pos });
      this.advanceLine();
    }

    this.expectToken('}');
    this.advanceLine();
    return events;
  }

  private parseViewBlock(): ViewElement[] {
    this.expectKeyword('view');
    this.expectToken('{');
    this.advanceLine();

    const elements: ViewElement[] = [];
    while (!this.isAtEnd() && !this.checkToken('}')) {
      elements.push(this.parseViewElement());
    }

    this.expectToken('}');
    this.advanceLine();
    return elements;
  }

  private parseViewElement(): ViewElement {
    const pos = this.getPosition();
    const line = this.currentLine();
    
    // Check for conditional
    let conditional: { expression: string; position: Position } | undefined;
    if (this.checkKeyword('when')) {
      this.advanceToken();
      const exprPos = this.getPosition();
      const expression = this.expectExpression();
      conditional = { expression, position: exprPos };
      this.advanceLine();
    }

    // Parse element: <tag attr="value"> or <tag> or text
    if (line.trim().startsWith('<')) {
      return this.parseElement(conditional, pos);
    } else {
      // Text content
      const textContent = line.trim();
      this.advanceLine();
      return {
        tag: '#text',
        attributes: new Map(),
        children: [],
        textContent,
        conditional,
        position: pos
      };
    }
  }

  private parseElement(conditional: { expression: string; position: Position } | undefined, pos: Position): ViewElement {
    const line = this.currentLine().trim();
    
    // Parse <tag attr="value" attr2="value2">
    const tagMatch = line.match(/^<(\w+)/);
    if (!tagMatch) {
      throw this.error('Invalid element syntax. Expected <tagName>');
    }
    
    const tag = tagMatch[1];
    const attributes = new Map<string, string>();
    const children: ViewElement[] = [];
    let style: StyleBlock | undefined;

    // Parse attributes
    const attrRegex = /(\w+)="([^"]*)"/g;
    let attrMatch;
    while ((attrMatch = attrRegex.exec(line)) !== null) {
      const attrName = attrMatch[1];
      const attrValue = attrMatch[2];
      
      if (attrName === 'style') {
        // Parse inline style block
        style = this.parseInlineStyle(attrValue);
      } else {
        attributes.set(attrName, attrValue);
      }
    }

    // Check if self-closing
    if (line.endsWith('/>')) {
      this.advanceLine();
      return { tag, attributes, children, conditional, style, position: pos };
    }

    // Check for closing tag on same line
    if (line.endsWith('>')) {
      this.advanceLine();
      
      // Parse children until closing tag
      while (!this.isAtEnd()) {
        const nextLine = this.currentLine().trim();
        if (nextLine === `</${tag}>`) {
          this.advanceLine();
          break;
        }
        children.push(this.parseViewElement());
      }
    }

    return { tag, attributes, children, conditional, style, position: pos };
  }

  private parseInlineStyle(styleContent: string): StyleBlock {
    const properties = new Map<string, string>();
    const pairs = styleContent.split(';').map(s => s.trim()).filter(s => s);
    
    for (const pair of pairs) {
      const [key, value] = pair.split(':').map(s => s.trim());
      if (key && value) {
        properties.set(key, value);
      }
    }

    return {
      properties,
      position: this.getPosition()
    };
  }

  private parseStyleBlock(): StyleBlock {
    const pos = this.getPosition();
    this.expectKeyword('style');
    this.expectToken('{');
    this.advanceLine();

    const properties = new Map<string, string>();

    while (!this.isAtEnd() && !this.checkToken('}')) {
      const line = this.currentLine().trim();
      if (line) {
        const [key, value] = line.split(':').map(s => s.trim());
        if (key && value) {
          properties.set(key, value);
        }
      }
      this.advanceLine();
    }

    this.expectToken('}');
    this.advanceLine();

    return { properties, position: pos };
  }

  private parseEffect(): Effect {
    const pos = this.getPosition();
    this.expectKeyword('effect');
    
    const type = this.expectIdentifier();
    if (type !== 'mount' && type !== 'unmount' && type !== 'update') {
      throw this.error(`Invalid effect type: ${type}. Expected: mount, unmount, or update`);
    }

    let dependencies: string[] | undefined;
    if (this.checkToken('[')) {
      this.advanceToken();
      dependencies = [];
      while (!this.checkToken(']')) {
        dependencies.push(this.expectIdentifier());
        if (this.checkToken(',')) {
          this.advanceToken();
        }
      }
      this.expectToken(']');
    }

    this.advanceLine();
    return { type, dependencies, position: pos };
  }

  private parseEventHandler(): EventHandler {
    const pos = this.getPosition();
    this.expectKeyword('on');
    const eventName = this.expectIdentifier();
    this.expectToken('{');
    this.advanceLine();
    
    // Parse handler body (simplified - just consume until closing brace)
    while (!this.isAtEnd() && !this.checkToken('}')) {
      this.advanceLine();
    }
    
    this.expectToken('}');
    this.advanceLine();
    
    return {
      eventName,
      handlerName: `handle${eventName.charAt(0).toUpperCase() + eventName.slice(1)}`,
      position: pos
    };
  }

  // Helper methods
  private currentLine(): string {
    if (this.currentLine >= this.lines.length) {
      return '';
    }
    return this.lines[this.currentLine];
  }

  private advanceLine(): void {
    this.currentLine++;
    this.currentColumn = 0;
  }

  private advanceToken(): void {
    const line = this.currentLine();
    const trimmed = line.trim();
    if (trimmed.length > 0) {
      this.currentColumn += line.length - trimmed.length;
    }
  }

  private isAtEnd(): boolean {
    return this.currentLine >= this.lines.length;
  }

  private peekKeyword(): string {
    const line = this.currentLine().trim();
    const match = line.match(/^(\w+)/);
    return match ? match[1] : '';
  }

  private checkKeyword(keyword: string): boolean {
    return this.peekKeyword() === keyword;
  }

  private checkToken(token: string): boolean {
    const line = this.currentLine().trim();
    return line.startsWith(token) || line.includes(token);
  }

  private expectKeyword(keyword: string): void {
    if (!this.checkKeyword(keyword)) {
      throw this.error(`Expected keyword: ${keyword}`);
    }
    this.advanceToken();
  }

  private expectToken(token: string): void {
    const line = this.currentLine().trim();
    if (!line.includes(token)) {
      throw this.error(`Expected token: ${token}`);
    }
    // Advance past the token
    const index = line.indexOf(token);
    this.currentColumn += index + token.length;
  }

  private expectIdentifier(): string {
    const line = this.currentLine().trim();
    const match = line.match(/^(\w+)/);
    if (!match) {
      throw this.error('Expected identifier');
    }
    this.advanceToken();
    return match[1];
  }

  private expectType(): string {
    const line = this.currentLine().trim();
    // Extract type after colon
    const match = line.match(/:\s*(\w+)/);
    if (!match) {
      throw this.error('Expected type');
    }
    return match[1];
  }

  private expectValue(): string {
    const line = this.currentLine().trim();
    // Extract value after =
    const match = line.match(/=\s*(.+)/);
    if (!match) {
      throw this.error('Expected value');
    }
    return match[1].trim();
  }

  private expectExpression(): string {
    const line = this.currentLine().trim();
    // Extract expression after 'when'
    const match = line.match(/when\s+(.+)/);
    if (!match) {
      throw this.error('Expected expression');
    }
    return match[1].trim();
  }

  private getPosition(): Position {
    return {
      line: this.currentLine + 1,
      column: this.currentColumn + 1
    };
  }

  private error(message: string): ParseError {
    return new ParseError(message, this.getPosition());
  }
}
