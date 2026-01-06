/**
 * React compiler for Simplr
 * Generates clean TypeScript React code (TSX) with hooks
 */

import { Component, ViewElement, StyleBlock } from '@simplr/core';
import { escapeString, generateStyleObject, interpolateReferences } from '../shared/utils';

export class ReactCompiler {
  compile(component: Component): string {
    const imports = this.generateImports(component);
    const propsInterface = this.generatePropsInterface(component);
    const componentCode = this.generateComponent(component);
    
    return `${imports}\n\n${propsInterface}\n\n${componentCode}`;
  }

  private generateImports(component: Component): string {
    const imports: string[] = ['import React from "react";'];
    
    if (component.effects.length > 0) {
      imports.push('import { useEffect } from "react";');
    }
    
    return imports.join('\n');
  }

  private generatePropsInterface(component: Component): string {
    if (component.props.length === 0) {
      return '';
    }

    const props = component.props.map(prop => {
      return `  readonly ${prop.name}: ${this.mapType(prop.type)};`;
    }).join('\n');

    return `interface ${component.name}Props {\n${props}\n}`;
  }

  private generateComponent(component: Component): string {
    const propsType = component.props.length > 0 ? `${component.name}Props` : '{}';
    const propsParam = component.props.length > 0 ? 'props' : '_props';
    
    const stateDeclarations = this.generateStateDeclarations(component);
    const effects = this.generateEffects(component);
    const eventHandlers = this.generateEventHandlers(component);
    const view = this.generateView(component.view, component);
    const styles = this.generateStyles(component);

    return `export function ${component.name}(${propsParam}: ${propsType}) {\n` +
           `${stateDeclarations}\n` +
           `${effects}\n` +
           `${eventHandlers}\n` +
           `${styles}\n` +
           `  return (\n` +
           `${this.indent(view, 4)}\n` +
           `  );\n` +
           `}`;
  }

  private generateStateDeclarations(component: Component): string {
    if (component.state.length === 0) {
      return '';
    }

    const declarations = component.state.map(state => {
      const type = state.inferredType || 'string';
      const value = this.formatValue(state.initialValue, type);
      return `  const [${state.name}, set${this.toPascalCase(state.name)}] = React.useState<${type}>(${value});`;
    });

    return declarations.join('\n');
  }

  private generateEffects(component: Component): string {
    if (component.effects.length === 0) {
      return '';
    }

    return component.effects.map(effect => {
      if (effect.type === 'mount') {
        return `  React.useEffect(() => {\n    // Mount effect\n  }, []);`;
      } else if (effect.type === 'unmount') {
        return `  React.useEffect(() => {\n    return () => {\n      // Unmount effect\n    };\n  }, []);`;
      } else if (effect.type === 'update') {
        const deps = effect.dependencies ? effect.dependencies.join(', ') : '';
        return `  React.useEffect(() => {\n    // Update effect\n  }, [${deps}]);`;
      }
      return '';
    }).join('\n');
  }

  private generateEventHandlers(component: Component): string {
    if (component.eventHandlers.length === 0) {
      return '';
    }

    return component.eventHandlers.map(handler => {
      return `  const ${handler.handlerName} = () => {\n    // Handle ${handler.eventName}\n  };`;
    }).join('\n');
  }

  private generateView(elements: ViewElement[], component: Component): string {
    if (elements.length === 0) {
      return 'null';
    }

    return elements.map(element => this.generateElement(element, component)).join('\n');
  }

  private generateElement(element: ViewElement, component: Component): string {
    let code = '';

    // Handle conditional rendering
    if (element.conditional) {
      code += `{${element.conditional.expression} && (\n`;
    }

    if (element.tag === '#text') {
      // Text node
      const text = element.textContent || '';
      const interpolated = interpolateReferences(text);
      code += interpolated;
    } else {
      // Element
      const tag = element.tag;
      const attrs = this.generateAttributes(element, component);
      const styleAttr = element.style ? ` style={${generateStyleObject(element.style)}}` : '';
      
      if (element.children.length === 0) {
        code += `<${tag}${attrs}${styleAttr} />`;
      } else {
        const children = element.children.map(child => 
          this.indent(this.generateElement(child, component), 2)
        ).join('\n');
        code += `<${tag}${attrs}${styleAttr}>\n${children}\n</${tag}>`;
      }
    }

    if (element.conditional) {
      code += '\n)}';
    }

    return code;
  }

  private generateAttributes(element: ViewElement, component: Component): string {
    const attrs: string[] = [];

    for (const [key, value] of element.attributes) {
      const interpolated = interpolateReferences(value);
      if (key === 'class') {
        attrs.push(`className="${interpolated}"`);
      } else if (key.startsWith('on') && key.length > 2) {
        // Event handler
        attrs.push(`${key}={${interpolated}}`);
      } else {
        attrs.push(`${key}="${interpolated}"`);
      }
    }

    return attrs.length > 0 ? ' ' + attrs.join(' ') : '';
  }

  private generateStyles(component: Component): string {
    if (!component.styles) {
      return '';
    }

    // For React, we'll generate inline styles in the root element
    // This is handled in the view generation
    return '';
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
      // Remove quotes if present, then add them back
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

  private toPascalCase(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  private indent(text: string, spaces: number): string {
    const indentStr = ' '.repeat(spaces);
    return text.split('\n').map(line => indentStr + line).join('\n');
  }
}
