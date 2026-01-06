/**
 * React reverse compiler
 * Converts React TSX code back to Simplr
 * This is a foundation implementation with best-effort conversion
 */

export class ReactReverse {
  private warnings: string[] = [];

  reverse(tsxCode: string): string {
    this.warnings = [];
    
    // Extract component name
    const componentName = this.extractComponentName(tsxCode);
    if (!componentName) {
      throw new Error('Could not detect component name');
    }

    // Extract props interface
    const props = this.extractProps(tsxCode, componentName);
    
    // Extract state declarations
    const state = this.extractState(tsxCode);
    
    // Extract JSX/return statement
    const view = this.extractView(tsxCode);
    
    // Extract effects
    const effects = this.extractEffects(tsxCode);
    
    // Extract event handlers
    const eventHandlers = this.extractEventHandlers(tsxCode);
    
    // Build Simplr code
    let simplr = `component ${componentName} {\n`;
    
    if (props.length > 0) {
      simplr += '  props {\n';
      for (const prop of props) {
        simplr += `    ${prop.name}: ${prop.type}\n`;
      }
      simplr += '  }\n\n';
    }
    
    if (state.length > 0) {
      simplr += '  state {\n';
      for (const s of state) {
        simplr += `    ${s.name} = ${s.value}\n`;
      }
      simplr += '  }\n\n';
    }
    
    if (effects.length > 0) {
      for (const effect of effects) {
        simplr += `  effect ${effect.type}`;
        if (effect.dependencies && effect.dependencies.length > 0) {
          simplr += ` [${effect.dependencies.join(', ')}]`;
        }
        simplr += '\n';
      }
      simplr += '\n';
    }
    
    if (eventHandlers.length > 0) {
      simplr += '  events {\n';
      for (const handler of eventHandlers) {
        simplr += `    ${handler.eventName}\n`;
      }
      simplr += '  }\n\n';
      
      for (const handler of eventHandlers) {
        simplr += `  on ${handler.eventName} {\n    // Handler body\n  }\n\n`;
      }
    }
    
    simplr += '  view {\n';
    simplr += this.indentView(view, 4);
    simplr += '\n  }\n';
    simplr += '}\n';
    
    // Emit warnings
    if (this.warnings.length > 0) {
      simplr += '\n// Warnings:\n';
      for (const warning of this.warnings) {
        simplr += `// ${warning}\n`;
      }
    }
    
    return simplr;
  }

  private extractComponentName(code: string): string | null {
    // Match: export function ComponentName
    const match = code.match(/export\s+function\s+(\w+)/);
    if (match) {
      return match[1];
    }
    
    // Match: function ComponentName
    const match2 = code.match(/function\s+(\w+)\s*\(/);
    if (match2) {
      return match2[1];
    }
    
    return null;
  }

  private extractProps(code: string, componentName: string): Array<{ name: string; type: string }> {
    const props: Array<{ name: string; type: string }> = [];
    
    // Look for interface ComponentNameProps
    const interfaceMatch = code.match(/interface\s+(\w+Props)\s*\{([^}]+)\}/);
    if (interfaceMatch) {
      const propsBody = interfaceMatch[2];
      const propRegex = /(\w+):\s*(\w+)/g;
      let propMatch;
      while ((propMatch = propRegex.exec(propsBody)) !== null) {
        props.push({
          name: propMatch[1],
          type: propMatch[2]
        });
      }
    }
    
    return props;
  }

  private extractState(code: string): Array<{ name: string; value: string }> {
    const state: Array<{ name: string; value: string }> = [];
    
    // Match: const [name, setName] = useState<Type>(value)
    const useStateRegex = /const\s+\[(\w+),\s*set\w+\]\s*=\s*(?:React\.)?useState(?:<[^>]+>)?\(([^)]+)\)/g;
    let match;
    while ((match = useStateRegex.exec(code)) !== null) {
      state.push({
        name: match[1],
        value: match[2].trim()
      });
    }
    
    return state;
  }

  private extractView(code: string): string {
    // Find return statement with JSX
    const returnMatch = code.match(/return\s*\(([\s\S]*?)\)\s*;/);
    if (returnMatch) {
      return this.convertJSXToSimplr(returnMatch[1]);
    }
    
    this.warnings.push('Could not extract view - no return statement found');
    return '';
  }

  private convertJSXToSimplr(jsx: string): string {
    // Simple conversion - this is a foundation
    // Remove extra whitespace
    let simplr = jsx.trim();
    
    // Convert JSX attributes
    simplr = simplr.replace(/className=/g, 'class=');
    simplr = simplr.replace(/style=\{\{([^}]+)\}\}/g, (match, content) => {
      return `style="${content}"`;
    });
    
    // Convert conditional rendering
    simplr = simplr.replace(/\{([^}]+)\s*&&\s*\(/g, 'when $1\n');
    
    // Convert {variable} to {variable} (keep as is)
    // This is already correct for Simplr
    
    // Convert self-closing tags
    simplr = simplr.replace(/<(\w+)([^>]*)\s*\/>/g, '<$1$2 />');
    
    return simplr;
  }

  private extractEffects(code: string): Array<{ type: 'mount' | 'unmount' | 'update'; dependencies?: string[] }> {
    const effects: Array<{ type: 'mount' | 'unmount' | 'update'; dependencies?: string[] }> = [];
    
    // Match useEffect hooks
    const useEffectRegex = /(?:React\.)?useEffect\s*\(\s*\(\)\s*=>\s*\{[\s\S]*?\},\s*\[([^\]]*)\]\s*\)/g;
    let match;
    while ((match = useEffectRegex.exec(code)) !== null) {
      const deps = match[1].trim();
      if (deps === '') {
        effects.push({ type: 'mount' });
      } else {
        const dependencies = deps.split(',').map(d => d.trim()).filter(d => d);
        effects.push({ type: 'update', dependencies });
      }
    }
    
    // Match useEffect with cleanup (unmount)
    const unmountRegex = /(?:React\.)?useEffect\s*\(\s*\(\)\s*=>\s*\{[\s\S]*?return\s+\(\)\s*=>/g;
    if (unmountRegex.test(code)) {
      effects.push({ type: 'unmount' });
    }
    
    return effects;
  }

  private extractEventHandlers(code: string): Array<{ eventName: string }> {
    const handlers: Array<{ eventName: string }> = [];
    
    // Match: const handleEventName = () => {
    const handlerRegex = /const\s+handle(\w+)\s*=/g;
    let match;
    while ((match = handlerRegex.exec(code)) !== null) {
      const eventName = match[1].charAt(0).toLowerCase() + match[1].slice(1);
      handlers.push({ eventName });
    }
    
    return handlers;
  }

  private indentView(view: string, spaces: number): string {
    const indentStr = ' '.repeat(spaces);
    return view.split('\n').map(line => indentStr + line).join('\n');
  }

  getWarnings(): string[] {
    return this.warnings;
  }
}
