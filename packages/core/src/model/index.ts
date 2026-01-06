/**
 * Intermediate representation model for Simplr components
 * This is a neutral model that can be compiled to any target framework
 */

export interface Position {
  line: number;
  column: number;
}

export interface Prop {
  name: string;
  type: string;
  position: Position;
}

export interface State {
  name: string;
  initialValue: string;
  inferredType?: string;
  position: Position;
}

export interface Event {
  name: string;
  position: Position;
}

export interface EventHandler {
  eventName: string;
  handlerName: string;
  position: Position;
}

export interface StyleBlock {
  properties: Map<string, string>;
  position: Position;
}

export interface Effect {
  type: 'mount' | 'unmount' | 'update';
  dependencies?: string[];
  position: Position;
}

export interface ViewElement {
  tag: string;
  attributes: Map<string, string>;
  children: ViewElement[];
  textContent?: string;
  conditional?: {
    expression: string;
    position: Position;
  };
  style?: StyleBlock;
  position: Position;
}

export interface Component {
  name: string;
  props: Prop[];
  state: State[];
  events: Event[];
  eventHandlers: EventHandler[];
  view: ViewElement[];
  styles?: StyleBlock;
  effects: Effect[];
  position: Position;
}
