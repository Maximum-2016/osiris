import { describe, expect, it } from 'vitest';
import { prefixFor } from './cctv-locate';

describe('camera id prefixes', () => {
  it('picks the longest source that owns the id', () => {
    expect(prefixFor('pa511-4129')).toBe('pa511-');
    expect(prefixFor('on-1326')).toBe('on-');
    expect(prefixFor('njta-41')).toBe('njta-');
    expect(prefixFor('cal-99')).toBe('cal-');
    expect(prefixFor('jp-river-010006')).toBe('jp-river-');
    expect(prefixFor('jp-shibuya-crossing')).toBe('jp-');
    expect(prefixFor('nl-rws-12')).toBe('nl-rws-');
    expect(prefixFor('nl-5')).toBe('nl-');
    expect(prefixFor('itd-3')).toBe('itd-');
    expect(prefixFor('it-aspi-3')).toBe('it-aspi-');
    expect(prefixFor('bc-cam-583')).toBe('bc-cam-');
    expect(prefixFor('not-a-camera')).toBeNull();
  });
});
