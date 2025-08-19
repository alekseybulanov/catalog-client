import mitt from 'mitt';
import type { Emitter } from 'mitt';

type Events = {
  dataUpdated: void;
};

const emitter: Emitter<Events> = mitt<Events>();

export const eventBus = {
  $on: emitter.on,
  $emit: emitter.emit,
};
