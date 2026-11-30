import { describe, expect, it } from 'vitest';
import { presentCamera } from './types';

describe('presentCamera', () => {
  it('sends a public still through the same-origin proxy and marks it jpg', () => {
    const cam = presentCamera({ id: 'pa511-4129', feed_url: 'https://www.511pa.com/map/Cctv/6178' });
    expect(cam.stream_type).toBe('jpg');
    expect(cam.feed_url).toBe('/api/cctv/proxy?url=' + encodeURIComponent('https://www.511pa.com/map/Cctv/6178'));
  });

  it('leaves a live stream and a shared-storage link alone', () => {
    const hls = presentCamera({
      feed_url: 'https://www.511pa.com/map/Cctv/1',
      stream_url: 'https://example.com/a.m3u8',
      stream_type: 'hls' as const,
    });
    expect(hls.stream_type).toBe('hls');
    expect(hls.feed_url).toBe('https://www.511pa.com/map/Cctv/1');

    const tfl = presentCamera({ feed_url: 'https://s3-eu-west-1.amazonaws.com/jamcams.tfl.gov.uk/1.jpg' });
    expect(tfl.feed_url).toBe('https://s3-eu-west-1.amazonaws.com/jamcams.tfl.gov.uk/1.jpg');
    expect(tfl.stream_type).toBeUndefined();
  });

  it('marks a still this site already serves', () => {
    const cam = presentCamera({ feed_url: '/api/cctv/texas/snapshot?district=DAL&id=1' });
    expect(cam.stream_type).toBe('jpg');
    expect(cam.feed_url).toBe('/api/cctv/texas/snapshot?district=DAL&id=1');
  });
});
