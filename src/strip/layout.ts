export const POSES_PER_SEAT = 4;

const STRIP_WIDTH = 1200;
const SINGLE_WIDTH = 600;
const PADDING = 48;
const GAP = 24;
const HEADER_HEIGHT = 96;
const FOOTER_HEIGHT = 200;
const MAX_SONG_LENGTH = 48;

export type SeatCount = 1 | 2 | 3;

export interface StripConfig {
  seats: SeatCount;
  names: readonly string[];
  cities: readonly string[];
  songTitle?: string;
  dateLabel: string;
}

export interface Cell {
  seat: number;
  pose: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export type TextBlockId =
  | 'header'
  | 'footer-counts'
  | 'footer-places'
  | 'footer-song'
  | 'footer-mark';

export interface TextBlock {
  id: TextBlockId;
  text: string;
  x: number;
  y: number;
  width: number;
  align: 'left' | 'center' | 'right';
  size: number;
  font: 'serif' | 'mono';
  tone: 'ink' | 'muted' | 'curtain';
}

export interface StripLayout {
  canvasSize: { width: number; height: number };
  cells: Cell[];
  textBlocks: TextBlock[];
}

export interface FooterInput {
  cities: readonly string[];
  songTitle?: string;
  dateLabel: string;
}

export interface FooterLines {
  counts: string;
  places: string;
  song: string | null;
}

function distinctCities(cities: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const city of cities) {
    const trimmed = city.trim();
    const key = trimmed.toLowerCase();
    if (trimmed === '' || seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

function shortenSong(title: string): string {
  return title.length > MAX_SONG_LENGTH
    ? `${title.slice(0, MAX_SONG_LENGTH - 1)}…`
    : title;
}

export function footerLines(input: FooterInput): FooterLines {
  const cities = distinctCities(input.cities);
  const song = input.songTitle?.trim() ?? '';
  const countParts = [`${POSES_PER_SEAT} POSES`];
  if (song !== '') countParts.push('1 SONG');
  if (cities.length > 0) {
    countParts.push(
      `${cities.length} ${cities.length === 1 ? 'CITY' : 'CITIES'}`,
    );
  }
  const placeParts = cities.length > 0 ? [cities.join(' × ')] : [];
  placeParts.push(input.dateLabel);
  return {
    counts: countParts.join(' · '),
    places: placeParts.join(' · '),
    song: song === '' ? null : `♪ ${shortenSong(song)}`,
  };
}

function headerText(names: readonly string[]): string {
  const cleaned = names.map((name) => name.trim()).filter(Boolean);
  return cleaned.length > 0 ? cleaned.join(' + ').toUpperCase() : 'HALVES';
}

function buildCells(seats: number, width: number): Cell[] {
  const size = (width - PADDING * 2 - GAP * (seats - 1)) / seats;
  const cells: Cell[] = [];
  for (let pose = 0; pose < POSES_PER_SEAT; pose += 1) {
    for (let seat = 0; seat < seats; seat += 1) {
      cells.push({
        seat,
        pose,
        x: PADDING + seat * (size + GAP),
        y: PADDING + HEADER_HEIGHT + pose * (size + GAP),
        width: size,
        height: size,
      });
    }
  }
  return cells;
}

type BlockInput = Pick<TextBlock, 'id' | 'text' | 'y' | 'size'> &
  Partial<TextBlock>;

function buildTextBlocks(
  config: StripConfig,
  width: number,
  footerTop: number,
): TextBlock[] {
  const lines = footerLines(config);
  const block = (partial: BlockInput): TextBlock => ({
    x: PADDING,
    width: width - PADDING * 2,
    align: 'left',
    font: 'mono',
    tone: 'ink',
    ...partial,
  });

  const blocks: TextBlock[] = [
    block({
      id: 'header',
      text: headerText(config.names),
      y: PADDING + 24,
      size: 40,
      font: 'serif',
    }),
    block({
      id: 'footer-counts',
      text: lines.counts,
      y: footerTop + 24,
      size: 28,
    }),
    block({
      id: 'footer-places',
      text: lines.places,
      y: footerTop + 72,
      size: 26,
      tone: 'muted',
    }),
  ];
  if (lines.song !== null) {
    blocks.push(
      block({
        id: 'footer-song',
        text: lines.song,
        y: footerTop + 116,
        size: 26,
        tone: 'curtain',
      }),
    );
  }
  blocks.push(
    block({
      id: 'footer-mark',
      text: 'made with Halves',
      y: footerTop + FOOTER_HEIGHT - 40,
      size: 18,
      tone: 'muted',
      align: 'right',
    }),
  );
  return blocks;
}

export function layoutStrip(config: StripConfig): StripLayout {
  const width = config.seats === 1 ? SINGLE_WIDTH : STRIP_WIDTH;
  const cells = buildCells(config.seats, width);
  const cellSize = cells[0].height;
  const gridBottom =
    PADDING +
    HEADER_HEIGHT +
    POSES_PER_SEAT * cellSize +
    (POSES_PER_SEAT - 1) * GAP;
  const footerTop = gridBottom + GAP;

  return {
    canvasSize: { width, height: footerTop + FOOTER_HEIGHT + PADDING },
    cells,
    textBlocks: buildTextBlocks(config, width, footerTop),
  };
}
