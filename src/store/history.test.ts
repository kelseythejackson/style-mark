import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_PARAMS } from '../engine/types';
import { useHistory } from './history';
import { useGradientStore } from './useGradientStore';

let now = 0;
vi.spyOn(performance, 'now').mockImplementation(() => now);
/** Move the clock on, past the burst window unless told otherwise. */
const later = (ms = 1000) => {
  now += ms;
};

const store = () => useGradientStore.getState();
const history = () => useHistory.getState();

beforeEach(() => {
  later();
  store().setParams(DEFAULT_PARAMS);
  useHistory.setState({ past: [], future: [] });
  later();
});

describe('undo history', () => {
  it('undoes and redoes a change', () => {
    store().setColor(0, '#123456');
    expect(history().past).toHaveLength(1);
    history().undo();
    expect(store().params.colors[0]).toBe(DEFAULT_PARAMS.colors[0]);
    history().redo();
    expect(store().params.colors[0]).toBe('#123456');
  });

  it('treats a quick burst, like a slider drag, as one step', () => {
    for (let i = 0; i < 20; i++) {
      store().setParam('speed', i / 10);
      later(16);
    }
    expect(history().past).toHaveLength(1);
    history().undo();
    expect(store().params.speed).toBe(DEFAULT_PARAMS.speed);
  });

  it('keeps separate edits as separate steps', () => {
    store().setParam('speed', 1);
    later();
    store().setParam('grain', 0.1);
    expect(history().past).toHaveLength(2);
    history().undo();
    expect(store().params).toMatchObject({ speed: 1, grain: DEFAULT_PARAMS.grain });
  });

  it('can undo loading a whole look', () => {
    const before = store().params;
    store().setParams({ ...DEFAULT_PARAMS, style: 'mesh', colors: ['#000000', '#111111', '#222222'] });
    history().undo();
    expect(store().params).toBe(before);
  });

  it('clears redo when a new edit is made', () => {
    store().setParam('speed', 1);
    later();
    history().undo();
    expect(history().future).toHaveLength(1);
    store().setParam('grain', 0.1);
    expect(history().future).toHaveLength(0);
  });

  it('does not record undo and redo themselves as edits', () => {
    store().setParam('speed', 1);
    later();
    history().undo();
    history().redo();
    history().undo();
    expect(history().past).toHaveLength(0);
    expect(history().future).toHaveLength(1);
  });

  it('ignores changes outside the look, such as switching views', () => {
    store().setView('outputs');
    store().togglePlaying();
    expect(history().past).toHaveLength(0);
  });

  it('does nothing when there is nothing to undo or redo', () => {
    const before = store().params;
    history().undo();
    history().redo();
    expect(store().params).toBe(before);
  });

  it('keeps at most 100 steps', () => {
    for (let i = 0; i < 120; i++) {
      store().setParam('seed', i);
      later();
    }
    expect(history().past).toHaveLength(100);
  });
});
