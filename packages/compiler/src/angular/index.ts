/**
 * Angular compiler for Simplr
 * Generates clean TypeScript Angular component code
 */

import { Component, ViewElement, StyleBlock } from '@simplr/core';
import { escapeString, camelToKebab, generateInlineStyle, interpolateReferences } from '../shared/utils';

export class AngularCompiler {
  compile(component: Component): { component: string; template: string; styles?: string } {
    const componentCode = this.generateComponent(component);
    const template = this.generateTemplate(component);
    const styles = component.styles ? this.generateStyles(component.styles) : undefined;

    return { component: componentCode, template, styles };
  }

  private generateComponent(component: Component): string {
    const imports = this.generateImports(component);
    const props = this.generateInputs(component);
    const events = this.generateOutputs(component);
    const state = this.generateState(component);
    const methods = this.generateMethods(component);
    const effects = this.generateEffects(component);

    const selector = camelToKebab(component.name);
    const templateUrl = `./${component.name.toLowerCase()}.component.html`;
    const styleUrl = component.styles ? `./${component.name.toLowerCase()}.component.css` : undefined;

    return `${imports}\n\n` +
           `@Component({\n` +
           `  selector: '${selector}',\n` +
           `  templateUrl: '${templateUrl}',\n` +
           (styleUrl ? `  styleUrls: ['${styleUrl}'],\n` : '') +
           `})\n` +
           `export class ${component.name}Component {\n` +
           `${state}\n` +
           `${props}\n` +
           `${events}\n` +
           `${methods}\n` +
           `${effects}\n` +
           `}`;
  }

  private generateImports(component: Component): string {
    const imports = ['import { Component'];
    
    if (component.props.length > 0) {
      imports.push('Input');
    }
    if (component.events.length > 0) {
      imports.push('Output', 'EventEmitter');
    }
    if (component.effects.length > 0) {
      imports.push('OnInit', 'OnDestroy', 'OnChanges');
    }
    
    imports.push("} from '@angular/core';");
    
    return imports.join(', ');
  }

  private generateInputs(component: Component): string {
    if (component.props.length === 0) {
      return '';
    }

    return component.props.map(prop => {
      return `  @Input() ${prop.name}!: ${this.mapType(prop.type)};`;
    }).join('\n');
  }

  private generateOutputs(component: Component): string {
    if (component.events.length === 0) {
      return '';
    }

    return component.events.map(event => {
      return `  @Output() ${event.name} = new EventEmitter<void>();`;
    }).join('\n');
  }

  private generateState(component: Component): string {
    if (component.state.length === 0) {
      return '';
    }

    return component.state.map(state => {
      const type = state.inferredType || 'string';
      const value = this.formatValue(state.initialValue, type);
      return `  ${state.name}: ${type} = ${value};`;
    }).join('\n');
  }

  private generateMethods(component: Component): string {
    if (component.eventHandlers.length === 0) {
      return '';
    }

    return component.eventHandlers.map(handler => {
      return `  ${handler.handlerName}(): void {\n    this.${handler.eventName}.emit();\n  }`;
    }).join('\n\n');
  }

  private generateEffects(component: Component): string {
    if (component.effects.length === 0) {
      return '';
    }

    const hasMount = component.effects.some(e => e.type === 'mount');
    const hasUnmount = component.effects.some(e => e.type === 'unmount');
    const hasUpdate = component.effects.some(e => e.type === 'update');

    const methods: string[] = [];

    if (hasMount) {
      methods.push('  ngOnInit(): void {\n    // Mount effect\n  }');
    }

    if (hasUnmount) {
      methods.push('  ngOnDestroy(): void {\n    // Unmount effect\n  }');
    }

    if (hasUpdate) {
      methods.push('  ngOnChanges(): void {\n    // Update effect\n  }');
    }

    return methods.join('\n\n');
  }

  private generateTemplate(component: Component): string {
    return this.generateView(component.view, component);
  }

  private generateView(elements: ViewElement[], component: Component): string {
    if (elements.length === 0) {
      return '';
    }

    return elements.map(element => this.generateElement(element, component)).join('\n');
  }

  private generateElement(element: ViewElement, component: Component): string {
    let code = '';

    if (element.tag === '#text') {
      // Text node
      const text = element.textContent || '';
      const interpolated = this.interpolateForAngular(text);
      code += interpolated;
    } else {
      // Element
      const tag = element.tag;
      const attrs = this.generateAttributes(element, component);
      const styleAttr = element.style ? ` [ngStyle]="{${generateInlineStyle(element.style)}}"` : '';
      
      // Handle conditional rendering
      const ngIfAttr = element.conditional ? ` *ngIf="${element.conditional.expression}"` : '';
      
      if (element.children.length === 0) {
        code += `<${tag}${ngIfAttr}${attrs}${styleAttr}></${tag}>`;
      } else {
        const children = this.indent(
          element.children.map(child => this.generateElement(child, component)).join('\n'),
          2
        );
        code += `<${tag}${ngIfAttr}${attrs}${styleAttr}>\n${children}\n</${tag}>`;
      }
    }

    return code;
  }

  private generateAttributes(element: ViewElement, component: Component): string {
    const attrs: string[] = [];

    for (const [key, value] of element.attributes) {
      const interpolated = this.interpolateForAngular(value);
      if (key.startsWith('on')) {
        // Event handler - convert onClick to (click)
        const eventName = key.substring(2).toLowerCase();
        attrs.push(`(${eventName})="${interpolated}()"`);
      } else {
        attrs.push(`${key}="${interpolated}"`);
      }
    }

    return attrs.length > 0 ? ' ' + attrs.join(' ') : '';
  }

  private interpolateForAngular(text: string): string {
    // Convert {propName} to {{propName}} for Angular interpolation
    return text.replace(/\{(\w+)\}/g, '{{$1}}');
  }

  private generateStyles(style: StyleBlock): string {
    const rules: string[] = [];
    for (const [key, value] of style.properties) {
      rules.push(`  ${key}: ${value};`);
    }
    return rules.join('\n');
  }

  private mapType(type: string): string {
    const typeMap: Record<string, string> = {
      'string': 'string',
      'number': 'number',
      'boolean': 'boolean'
    };
    return typeMap[type] || type;
  }

  private formatValue(value: string, type: string): string {
    if (type === 'string') {
      const clean = value.replace(/^["']|["']$/g, '');
      return `"${escapeString(clean)}"`;
    }
    if (type === 'number') {
      return value;
    }
    if (type === 'boolean') {
      return value;
    }
    return value;
  }

  private indent(text: string, spaces: number): string {
    const indentStr = ' '.repeat(spaces);
    return text.split('\n').map(line => indentStr + line).join('\n');
  }
}
