import { describe, expect, it } from 'vitest';
import { footerLines, layoutStrip, type StripConfig } from '@/strip/layout';

const duo: StripConfig = {
  seats: 2,
  names: ['Maya', 'Arjun'],
  cities: ['Pune', 'Berlin'],
  songTitle: 'Slow Dancing',
  dateLabel: '06 DEC 2026',
};

describe('layoutStrip', () => {
  it('lays a duo strip out as 4 rows of 2 square cells', () => {
    const layout = layoutStrip(duo);

    expect(layout.canvasSize).toEqual({ width: 1200, height: 2648 });
    expect(layout.cells).toHaveLength(8);
    expect(layout.cells[0]).toEqual({
      seat: 0,
      pose: 0,
      x: 48,
      y: 144,
      width: 540,
      height: 540,
    });
    expect(layout.cells[1]).toMatchObject({ seat: 1, pose: 0, x: 612, y: 144 });
    expect(layout.cells[2]).toMatchObject({ seat: 0, pose: 1, y: 708 });
  });

  it('lays a trio strip out as 3 columns that end at the right padding', () => {
    const layout = layoutStrip({
      ...duo,
      seats: 3,
      names: ['A', 'B', 'C'],
      cities: ['Pune', 'Berlin', 'Lima'],
    });
    const last = layout.cells[layout.cells.length - 1];

    expect(layout.cells).toHaveLength(12);
    expect(layout.cells[0].width).toBe(352);
    expect(last.x + last.width).toBe(1200 - 48);
  });

  it('uses a narrow single column for one seat', () => {
    const layout = layoutStrip({ ...duo, seats: 1, names: ['Maya'] });

    expect(layout.canvasSize.width).toBe(600);
    expect(layout.cells).toHaveLength(4);
    expect(layout.cells.every((cell) => cell.width === 504)).toBe(true);
  });

  it.each([1, 2, 3] as const)(
    'keeps every cell inside the canvas and clear of its neighbours (%i seats)',
    (seats) => {
      const layout = layoutStrip({ ...duo, seats });
      const { width, height } = layout.canvasSize;

      for (const cell of layout.cells) {
        expect(cell.x).toBeGreaterThanOrEqual(0);
        expect(cell.y).toBeGreaterThanOrEqual(0);
        expect(cell.x + cell.width).toBeLessThanOrEqual(width);
        expect(cell.y + cell.height).toBeLessThanOrEqual(height);
      }
      for (const [index, cell] of layout.cells.entries()) {
        for (const other of layout.cells.slice(index + 1)) {
          const apart =
            cell.x + cell.width <= other.x ||
            other.x + other.width <= cell.x ||
            cell.y + cell.height <= other.y ||
            other.y + other.height <= cell.y;
          expect(apart).toBe(true);
        }
      }
    },
  );

  it('places all text blocks inside the canvas', () => {
    const layout = layoutStrip(duo);

    for (const block of layout.textBlocks) {
      expect(block.x).toBeGreaterThanOrEqual(0);
      expect(block.x + block.width).toBeLessThanOrEqual(
        layout.canvasSize.width,
      );
      expect(block.y).toBeLessThan(layout.canvasSize.height);
    }
  });

  it('is pure: same input gives the same layout and the input is untouched', () => {
    const frozen: StripConfig = Object.freeze({
      ...duo,
      names: Object.freeze([...duo.names]) as string[],
      cities: Object.freeze([...duo.cities]) as string[],
    });

    expect(layoutStrip(frozen)).toEqual(layoutStrip(frozen));
  });

  it('shows the song line only when a song title is given', () => {
    const withSong = layoutStrip(duo).textBlocks.map((block) => block.id);
    const without = layoutStrip({
      ...duo,
      songTitle: undefined,
    }).textBlocks.map((block) => block.id);

    expect(withSong).toContain('footer-song');
    expect(without).not.toContain('footer-song');
  });

  it('falls back to the brand name in the header when nobody has a name', () => {
    const header = layoutStrip({ ...duo, names: [] }).textBlocks.find(
      (block) => block.id === 'header',
    );

    expect(header?.text).toBe('HALVES');
  });
});

describe('footerLines', () => {
  it('counts one city when everyone is in the same place', () => {
    const lines = footerLines({
      cities: ['Pune', ' pune '],
      songTitle: 'Slow Dancing',
      dateLabel: '06 DEC 2026',
    });

    expect(lines.counts).toBe('4 POSES · 1 SONG · 1 CITY');
    expect(lines.places).toBe('Pune · 06 DEC 2026');
    expect(lines.song).toBe('♪ Slow Dancing');
  });

  it('counts two cities for a long-distance duo', () => {
    const lines = footerLines({
      cities: ['Pune', 'Berlin'],
      songTitle: 'Slow Dancing',
      dateLabel: '06 DEC 2026',
    });

    expect(lines.counts).toBe('4 POSES · 1 SONG · 2 CITIES');
    expect(lines.places).toBe('Pune × Berlin · 06 DEC 2026');
  });

  it('counts three cities for a trio', () => {
    const lines = footerLines({
      cities: ['Pune', 'Berlin', 'Lima'],
      dateLabel: '06 DEC 2026',
    });

    expect(lines.counts).toBe('4 POSES · 3 CITIES');
    expect(lines.places).toBe('Pune × Berlin × Lima · 06 DEC 2026');
  });

  it('leaves out the parts nobody filled in', () => {
    const lines = footerLines({ cities: ['', '  '], dateLabel: '06 DEC 2026' });

    expect(lines.counts).toBe('4 POSES');
    expect(lines.places).toBe('06 DEC 2026');
    expect(lines.song).toBeNull();
  });

  it('shortens a very long song title', () => {
    const lines = footerLines({
      cities: [],
      songTitle: 'x'.repeat(200),
      dateLabel: '06 DEC 2026',
    });

    expect(lines.song).not.toBeNull();
    expect(lines.song!.length).toBeLessThanOrEqual(50);
  });
});
