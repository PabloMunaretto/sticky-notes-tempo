import { describe, expect, it } from 'vitest';
import { toBoardPoint, toClientPoint } from './geometry';
import { IDLE, transition } from './gestureMachine';
import type {
  Gesture,
  GestureConfig,
  GestureEvent,
  Outcome,
  PressTarget,
  Transition,
} from './gestureMachine';

type Id = 'n1';

const config: GestureConfig = {
  bounds: { width: 1000, height: 700 },
  minSize: { width: 80, height: 60 },
  threshold: 4,
  trash: { x: 900, y: 600, width: 80, height: 80 },
};
const noteRect = { x: 100, y: 100, width: 120, height: 90 };
const note = { kind: 'note', id: 'n1', rect: noteRect } as const;
const handle = { kind: 'handle', id: 'n1', rect: noteRect, handle: 'se' } as const;

const at = (x: number, y: number) =>
  toBoardPoint(toClientPoint({ clientX: x, clientY: y }), { x: 0, y: 0 });

function run(events: readonly GestureEvent<Id>[]) {
  let gesture: Gesture<Id> = IDLE;
  let outcome: Outcome<Id> | null = null;
  for (const event of events) {
    const next: Transition<Id> = transition(gesture, event, config);
    gesture = next.gesture;
    outcome = next.outcome;
  }
  return { gesture, outcome };
}

const press = (x: number, y: number, target: PressTarget<Id>) =>
  ({ type: 'press', point: at(x, y), target }) as const;
const move = (x: number, y: number) => ({ type: 'move', point: at(x, y) }) as const;
const release = (x: number, y: number) => ({ type: 'release', point: at(x, y) }) as const;
const cancel = { type: 'cancel' } as const;

describe('click versus drag', () => {
  it('treats a press that stays under the threshold as nothing', () => {
    const result = run([press(150, 150, note), move(153, 150), release(153, 150)]);
    expect(result).toEqual({ gesture: IDLE, outcome: null });
    expect(run([press(10, 10, { kind: 'board' }), release(10, 10)]).outcome).toBeNull();
    expect(run([press(10, 10, handle), release(10, 10)]).outcome).toBeNull();
  });

  it('starts the gesture exactly at the threshold, not before', () => {
    expect(run([press(150, 150, note), move(153, 150)]).gesture.kind).toBe('pressing');
    expect(run([press(150, 150, note), move(154, 150)]).gesture.kind).toBe('dragging');
  });

  it('still draws when the pointer is released far away with no move event', () => {
    const result = run([press(100, 100, { kind: 'board' }), release(300, 250)]);
    expect(result.outcome).toEqual({
      kind: 'created',
      rect: { x: 100, y: 100, width: 200, height: 150 },
    });
  });
});

describe('creating', () => {
  it('previews and commits the drawn rectangle', () => {
    const drawing = run([press(100, 100, { kind: 'board' }), move(300, 250)]);
    expect(drawing.gesture).toMatchObject({
      kind: 'creating',
      preview: { x: 100, y: 100, width: 200, height: 150 },
    });
    const done = run([press(100, 100, { kind: 'board' }), move(300, 250), release(300, 250)]);
    expect(done.outcome).toEqual({
      kind: 'created',
      rect: { x: 100, y: 100, width: 200, height: 150 },
    });
  });
});

describe('dragging', () => {
  it('moves by the pointer delta and commits on release', () => {
    const result = run([press(150, 150, note), move(250, 200), release(250, 200)]);
    expect(result.outcome).toEqual({
      kind: 'moved',
      id: 'n1',
      rect: { x: 200, y: 150, width: 120, height: 90 },
    });
  });

  it('stays inside the board', () => {
    const { gesture } = run([press(150, 150, note), move(-900, -900)]);
    expect(gesture).toMatchObject({ preview: { x: 0, y: 0 } });
  });

  it('deletes only when released over the trash, and flags the hover', () => {
    const over = run([press(150, 150, note), move(920, 640)]);
    expect(over.gesture).toMatchObject({ kind: 'dragging', overTrash: true });
    expect(run([press(150, 150, note), move(920, 640), release(920, 640)]).outcome).toEqual({
      kind: 'deleted',
      id: 'n1',
    });
    const away = run([press(150, 150, note), move(920, 640), move(400, 300), release(400, 300)]);
    expect(away.outcome).toMatchObject({ kind: 'moved' });
  });

  it('judges the trash by the pointer, not by the note preview', () => {
    const overlapping = run([
      press(210, 580, { ...note, rect: { ...noteRect, x: 890, y: 600 } }),
      move(214, 580),
    ]);
    expect(overlapping.gesture).toMatchObject({ overTrash: false });
    const overhang = { ...config, trash: { x: 990, y: 690, width: 80, height: 80 } };
    const dropped = transition(
      transition(IDLE, press(150, 150, note), overhang).gesture,
      move(1050, 720),
      overhang,
    );
    expect(dropped.gesture).toMatchObject({ overTrash: true });
  });

  it('never deletes when the board has no trash', () => {
    const noTrash = { ...config, trash: null };
    const started = transition(IDLE, press(150, 150, note), noTrash).gesture;
    const dragged = transition(started, move(920, 640), noTrash).gesture;
    expect(transition(dragged, release(920, 640), noTrash).outcome).toMatchObject({
      kind: 'moved',
    });
  });
});

describe('resizing', () => {
  it('applies the handle edges to the preview and commits on release', () => {
    const result = run([press(220, 190, handle), move(270, 220), release(270, 220)]);
    expect(result.outcome).toEqual({
      kind: 'resized',
      id: 'n1',
      rect: { x: 100, y: 100, width: 170, height: 120 },
    });
  });
});

describe('cancel and stray events', () => {
  it.each([
    ['pressing', [press(150, 150, note)]],
    ['creating', [press(10, 10, { kind: 'board' }), move(200, 200)]],
    ['dragging', [press(150, 150, note), move(300, 300)]],
    ['resizing', [press(220, 190, handle), move(300, 300)]],
  ] as const)('returns to idle without an outcome while %s', (_name, events) => {
    expect(run([...events, cancel])).toEqual({ gesture: IDLE, outcome: null });
  });

  it('ignores release and cancel while idle', () => {
    expect(run([release(5, 5)])).toEqual({ gesture: IDLE, outcome: null });
    expect(run([cancel])).toEqual({ gesture: IDLE, outcome: null });
  });

  it('ignores a second press and moves while idle', () => {
    const dragging = run([press(150, 150, note), move(300, 300)]);
    const again = transition(dragging.gesture, press(5, 5, { kind: 'board' }), config);
    expect(again.gesture).toBe(dragging.gesture);
    expect(run([move(50, 50)]).gesture).toEqual(IDLE);
  });
});
