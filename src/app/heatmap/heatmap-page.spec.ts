import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Habit } from '../habits/habit';
import { HABIT_STORAGE, HabitStore } from '../habits/habit-store';
import { saveHabits, STORAGE_KEY } from '../habits/habit-storage';
import { EMPTY_STREAK } from '../habits/streak';
import { createMemoryStorage, MemoryStorage } from '../habits/testing/memory-storage';
import { HeatmapPage } from './heatmap-page';

function habit(name: string, completedDates: string[]): Habit {
  return {
    id: name,
    name,
    createdAt: new Date().toISOString(),
    completedDates,
    streak: EMPTY_STREAK,
  };
}

async function createPage(
  habits: Habit[],
  prepare?: (storage: MemoryStorage) => void,
): Promise<{ fixture: ComponentFixture<HeatmapPage>; storage: MemoryStorage }> {
  const storage = createMemoryStorage();
  if (habits.length > 0) {
    saveHabits(storage, habits, new Date());
  }
  prepare?.(storage);
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: HABIT_STORAGE, useValue: storage }],
  });
  const fixture = TestBed.createComponent(HeatmapPage);
  await fixture.whenStable();
  return { fixture, storage };
}

function root(fixture: ComponentFixture<HeatmapPage>): HTMLElement {
  return fixture.nativeElement as HTMLElement;
}

function cells(fixture: ComponentFixture<HeatmapPage>): HTMLElement[] {
  return Array.from(root(fixture).querySelectorAll<HTMLElement>('[role="gridcell"]'));
}

function cellOn(fixture: ComponentFixture<HeatmapPage>, date: string): HTMLElement {
  const cell = root(fixture).querySelector<HTMLElement>(`[data-date="${date}"]`);
  if (cell === null) {
    throw new Error(`No cell on ${date}`);
  }
  return cell;
}

function texts(elements: Iterable<Element>): string[] {
  return Array.from(elements, (element) => element.textContent?.trim() ?? '');
}

async function choose(fixture: ComponentFixture<HeatmapPage>, value: string): Promise<void> {
  const select = root(fixture).querySelector('select') as HTMLSelectElement;
  select.value = value;
  select.dispatchEvent(new Event('change'));
  await fixture.whenStable();
}

function fourHabits(): Habit[] {
  return [
    habit('Read', ['2026-12-20', '2026-12-19', '2026-12-18', '2026-12-17']),
    habit('Run', ['2026-12-20', '2026-12-19', '2026-12-18']),
    habit('Write', ['2026-12-20', '2026-12-19']),
    habit('Stretch', ['2026-12-20']),
  ];
}

function press(el: HTMLElement, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(event);
  return event;
}

function activeDate(): string | null | undefined {
  return document.activeElement?.getAttribute('data-date');
}

function detailsLine(fixture: ComponentFixture<HeatmapPage>): string {
  return root(fixture).querySelector('#heatmap-details')?.textContent?.trim() ?? '';
}

function threeOfFour(): Habit[] {
  return [
    habit('Read', ['2026-12-22', '2026-12-20']),
    habit('Run', ['2026-12-22', '2026-12-20']),
    habit('Write', ['2026-12-22', '2026-12-20']),
    habit('Stretch', ['2026-12-20']),
  ];
}

describe('HeatmapPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 22, 9, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('shows 84 days ending today, with today ringed and Mon/Wed/Fri labels', async () => {
    const { fixture } = await createPage(fourHabits());
    const dates = cells(fixture).map((cell) => cell.dataset['date'] ?? '');
    expect(dates).toHaveLength(84);
    expect(new Set(dates).size).toBe(84);
    expect([...dates].sort().at(-1)).toBe('2026-12-22');
    const ringed = cells(fixture).filter((cell) => cell.classList.contains('ring-2'));
    expect(ringed).toEqual([cellOn(fixture, '2026-12-22')]);
    for (const row of Array.from(root(fixture).querySelectorAll('tbody tr'))) {
      expect(row.querySelectorAll('td')).toHaveLength(13);
    }
    expect(texts(root(fixture).querySelectorAll('tbody th'))).toEqual([
      'Mon',
      '',
      'Wed',
      '',
      'Fri',
      '',
      '',
    ]);
  });

  it('shades a day by how many of the habits were done', async () => {
    const { fixture } = await createPage(fourHabits());
    expect(cellOn(fixture, '2026-12-20').dataset['level']).toBe('3');
    expect(cellOn(fixture, '2026-12-19').dataset['level']).toBe('2');
    expect(cellOn(fixture, '2026-12-18').dataset['level']).toBe('1');
    expect(cellOn(fixture, '2026-12-17').dataset['level']).toBe('1');
    expect(cellOn(fixture, '2026-12-16').dataset['level']).toBe('0');
  });

  it('gives each day a full screen-reader label', async () => {
    const { fixture } = await createPage(fourHabits());
    expect(cellOn(fixture, '2026-12-19').getAttribute('aria-label')).toBe(
      'Saturday, December 19, 2026: 3 of 4 habits done',
    );
    expect(cellOn(fixture, '2026-12-16').getAttribute('aria-label')).toBe(
      'Wednesday, December 16, 2026: 0 of 4 habits done',
    );
  });

  it('offers All habits then each habit in list order', async () => {
    const { fixture } = await createPage(fourHabits());
    expect(texts(root(fixture).querySelectorAll('option'))).toEqual([
      'All habits',
      'Read',
      'Run',
      'Write',
      'Stretch',
    ]);
  });

  it('shows one habit as done or not done', async () => {
    const { fixture } = await createPage([
      habit('Read', ['2026-12-20', '2026-12-18']),
      habit('Run', ['2026-12-16']),
    ]);
    await choose(fixture, 'Read');
    const done = cells(fixture).filter((cell) => cell.dataset['level'] === '3');
    expect(done.map((cell) => cell.dataset['date'])).toEqual(
      expect.arrayContaining(['2026-12-20', '2026-12-18']),
    );
    expect(done).toHaveLength(2);
    expect(cells(fixture).every((cell) => ['0', '3'].includes(cell.dataset['level'] ?? ''))).toBe(
      true,
    );
    expect(texts(root(fixture).querySelectorAll('ul li'))).toEqual(['Not done', 'Done']);
    expect(cellOn(fixture, '2026-12-20').getAttribute('aria-label')).toBe(
      'Sunday, December 20, 2026: Read done',
    );
    expect(cellOn(fixture, '2026-12-16').getAttribute('aria-label')).toBe(
      'Wednesday, December 16, 2026: Read not done',
    );
  });

  it('restores the four shades and legend when switching back to all habits', async () => {
    const { fixture } = await createPage(fourHabits());
    await choose(fixture, 'Read');
    await choose(fixture, '');
    expect(cellOn(fixture, '2026-12-19').dataset['level']).toBe('2');
    expect(texts(root(fixture).querySelectorAll('ul li'))).toEqual(['None', 'Some', 'Most', 'All']);
  });

  it('uses only the none and all shades when there is a single habit', async () => {
    const { fixture } = await createPage([habit('Read', ['2026-12-20'])]);
    expect(cellOn(fixture, '2026-12-20').dataset['level']).toBe('3');
    const others = cells(fixture).filter((cell) => cell.dataset['date'] !== '2026-12-20');
    expect(others.every((cell) => cell.dataset['level'] === '0')).toBe(true);
  });

  it('updates without a reload when a habit is checked off', async () => {
    const { fixture } = await createPage(fourHabits());
    expect(cellOn(fixture, '2026-12-22').dataset['level']).toBe('0');
    TestBed.inject(HabitStore).setDoneToday('Read', true);
    await fixture.whenStable();
    expect(cellOn(fixture, '2026-12-22').dataset['level']).toBe('1');
  });

  it('shows a friendly empty state with a link and a button to Habits (AC5)', async () => {
    const { fixture } = await createPage([]);
    const text = root(fixture).textContent ?? '';
    expect(text).toContain('Nothing to show yet');
    expect(text).toContain('Add a habit on the Habits page to see your calendar.');
    const links = Array.from(root(fixture).querySelectorAll('a'));
    expect(links.map((link) => link.textContent?.trim())).toEqual(['Habits page', 'Go to Habits']);
    expect(links.every((link) => link.getAttribute('href') === '/')).toBe(true);
    expect(root(fixture).querySelector('h1')?.textContent).toContain('Calendar');
    expect(root(fixture).querySelector('table')).toBeNull();
    expect(root(fixture).querySelector('select')).toBeNull();
    expect(root(fixture).querySelector('ul')).toBeNull();
  });

  it('shows the empty state for unreadable saved data', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { fixture } = await createPage([], (storage) => storage.setItem(STORAGE_KEY, 'not json'));
    expect(root(fixture).textContent).toContain('Nothing to show yet');
    expect(root(fixture).querySelector('table')).toBeNull();
  });

  it('ignores saved dates outside the 84-day window', async () => {
    const { fixture } = await createPage([habit('Read', ['2026-09-29', '2027-01-05'])]);
    expect(cells(fixture)).toHaveLength(84);
    expect(cells(fixture).every((cell) => cell.dataset['level'] === '0')).toBe(true);
  });

  it('shows a habit name containing HTML as plain text', async () => {
    const { fixture } = await createPage([habit('<b>Read</b>', ['2026-12-20'])]);
    const option = root(fixture).querySelectorAll('option')[1];
    expect(option.textContent).toBe('<b>Read</b>');
    expect(root(fixture).querySelector('select b')).toBeNull();
    await choose(fixture, '<b>Read</b>');
    expect(cellOn(fixture, '2026-12-16').getAttribute('aria-label')).toMatch(
      /<b>Read<\/b> not done$/,
    );
    expect(cellOn(fixture, '2026-12-20').getAttribute('aria-label')).toMatch(/<b>Read<\/b> done$/);
    expect(root(fixture).querySelector('table b')).toBeNull();
  });

  describe('look and summary', () => {
    it('centres the grid in a fit-content wrapper inside one card (AC6)', async () => {
      const { fixture } = await createPage(fourHabits());
      const wrapper = root(fixture).querySelector('table')?.parentElement as HTMLElement;
      expect(wrapper.classList).toContain('mx-auto');
      expect(wrapper.classList).toContain('w-fit');
      expect(root(fixture).querySelectorAll('app-card')).toHaveLength(1);
    });

    it('labels the months above the grid and the labels span the 13 columns (AC6)', async () => {
      const { fixture } = await createPage(fourHabits());
      const labels = Array.from(root(fixture).querySelectorAll('thead th'));
      expect(texts(labels)).toEqual(['Oct', 'Nov', 'Dec']);
      const spans = labels.map((label) => Number(label.getAttribute('colspan')));
      expect(spans).toEqual([4, 5, 4]);
      expect(spans.reduce((sum, span) => sum + span, 0)).toBe(13);
      expect(root(fixture).querySelector('thead')?.getAttribute('aria-hidden')).toBe('true');
    });

    it('summarises days with a habit done and the best day for all habits (AC6)', async () => {
      const { fixture } = await createPage(fourHabits());
      expect(texts(root(fixture).querySelectorAll('#heatmap-summary p'))).toEqual([
        'Days with a habit done: 4 of 84',
        'Best day: Sun, Dec 20 (4 of 4)',
      ]);
      expect(root(fixture).querySelector('#heatmap-summary')?.closest('[aria-live]')).toBeNull();
    });

    it('summarises the days done for one picked habit', async () => {
      const { fixture } = await createPage(fourHabits());
      await choose(fixture, 'Run');
      expect(texts(root(fixture).querySelectorAll('#heatmap-summary p'))).toEqual([
        'Days done: 3 of 84',
      ]);
    });

    it('says none are done yet when nothing was completed', async () => {
      const { fixture } = await createPage([habit('Read', [])]);
      expect(texts(root(fixture).querySelectorAll('#heatmap-summary p'))).toEqual([
        'No habits done in the last 12 weeks yet.',
      ]);
    });

    it('picks the latest day when two days tie for best', async () => {
      const { fixture } = await createPage([habit('Read', ['2026-12-10', '2026-12-18'])]);
      await choose(fixture, '');
      expect(texts(root(fixture).querySelectorAll('#heatmap-summary p'))[1]).toBe(
        'Best day: Fri, Dec 18 (1 of 1)',
      );
    });

    it('uses the theme tokens for the shades and the today ring', async () => {
      const { fixture } = await createPage(fourHabits());
      expect(cellOn(fixture, '2026-12-20').classList).toContain('bg-heat-3');
      expect(cellOn(fixture, '2026-12-16').classList).toContain('bg-heat-0');
      expect(cellOn(fixture, '2026-12-22').classList).toContain('ring-ink');
    });
  });

  describe('details line', () => {
    it('starts on today and follows hover and focus, hover winning', async () => {
      const { fixture } = await createPage(threeOfFour());
      expect(detailsLine(fixture)).toBe('Tue, Dec 22, 2026: 3 of 4 habits done');
      cellOn(fixture, '2026-12-20').dispatchEvent(new MouseEvent('mouseenter'));
      await fixture.whenStable();
      expect(detailsLine(fixture)).toBe('Sun, Dec 20, 2026: 4 of 4 habits done');
      root(fixture).querySelector('table')?.dispatchEvent(new MouseEvent('mouseleave'));
      await fixture.whenStable();
      expect(detailsLine(fixture)).toBe('Tue, Dec 22, 2026: 3 of 4 habits done');
      cellOn(fixture, '2026-12-19').focus();
      await fixture.whenStable();
      expect(detailsLine(fixture)).toBe('Sat, Dec 19, 2026: 0 of 4 habits done');
      cellOn(fixture, '2026-12-20').dispatchEvent(new MouseEvent('mouseenter'));
      await fixture.whenStable();
      expect(detailsLine(fixture)).toBe('Sun, Dec 20, 2026: 4 of 4 habits done');
    });

    it('describes one habit when chosen', async () => {
      const { fixture } = await createPage(
        threeOfFour()
          .slice(0, 1)
          .concat([habit('Run', [])]),
      );
      await choose(fixture, 'Run');
      expect(detailsLine(fixture)).toBe('Tue, Dec 22, 2026: Run not done');
    });

    it('is not a live region', async () => {
      const { fixture } = await createPage(threeOfFour());
      expect(root(fixture).querySelector('[aria-live]')).toBeNull();
    });

    it('shows a habit name containing HTML as plain text', async () => {
      const { fixture } = await createPage([habit('<b>Read</b>', [])]);
      await choose(fixture, '<b>Read</b>');
      const line = root(fixture).querySelector('#heatmap-details') as HTMLElement;
      expect(line.textContent).toContain('<b>Read</b>');
      expect(line.querySelector('b')).toBeNull();
    });
  });

  describe('keyboard', () => {
    it('has one roving tab stop, starting on today and following focus', async () => {
      const { fixture } = await createPage(threeOfFour());
      const stops = cells(fixture).filter((cell) => cell.getAttribute('tabindex') === '0');
      expect(stops).toEqual([cellOn(fixture, '2026-12-22')]);
      expect(
        cells(fixture)
          .filter((cell) => cell !== stops[0])
          .every((cell) => cell.getAttribute('tabindex') === '-1'),
      ).toBe(true);
      cellOn(fixture, '2026-12-15').focus();
      await fixture.whenStable();
      expect(cellOn(fixture, '2026-12-15').getAttribute('tabindex')).toBe('0');
      expect(cellOn(fixture, '2026-12-22').getAttribute('tabindex')).toBe('-1');
    });

    it('moves a day with Up and Down and a week with Left and Right', async () => {
      const { fixture } = await createPage(threeOfFour());
      const today = cellOn(fixture, '2026-12-22');
      today.focus();
      press(today, 'ArrowLeft');
      expect(activeDate()).toBe('2026-12-15');
      press(cellOn(fixture, '2026-12-15'), 'ArrowRight');
      expect(activeDate()).toBe('2026-12-22');
      press(cellOn(fixture, '2026-12-22'), 'ArrowUp');
      expect(activeDate()).toBe('2026-12-21');
      press(cellOn(fixture, '2026-12-21'), 'ArrowDown');
      expect(activeDate()).toBe('2026-12-22');
      press(cellOn(fixture, '2026-12-22'), 'ArrowUp');
      await fixture.whenStable();
      expect(detailsLine(fixture)).toBe('Mon, Dec 21, 2026: 0 of 4 habits done');
      expect(cellOn(fixture, '2026-12-21').getAttribute('tabindex')).toBe('0');
    });

    it('stops at the first and last day', async () => {
      const { fixture } = await createPage(threeOfFour());
      const today = cellOn(fixture, '2026-12-22');
      today.focus();
      expect(press(today, 'ArrowRight').defaultPrevented).toBe(true);
      press(today, 'ArrowDown');
      expect(activeDate()).toBe('2026-12-22');
      const first = cellOn(fixture, '2026-09-30');
      first.focus();
      expect(press(first, 'ArrowLeft').defaultPrevented).toBe(true);
      press(first, 'ArrowUp');
      expect(activeDate()).toBe('2026-09-30');
      press(first, 'ArrowRight');
      expect(activeDate()).toBe('2026-10-07');
    });

    it('leaves other keys alone', async () => {
      const { fixture } = await createPage(threeOfFour());
      const today = cellOn(fixture, '2026-12-22');
      today.focus();
      expect(press(today, 'Tab').defaultPrevented).toBe(false);
      expect(press(today, 'a').defaultPrevented).toBe(false);
      expect(activeDate()).toBe('2026-12-22');
    });

    it.each(['altKey', 'ctrlKey', 'metaKey', 'shiftKey'])(
      'leaves an arrow pressed with %s to the browser',
      async (modifier) => {
        const { fixture } = await createPage(threeOfFour());
        const today = cellOn(fixture, '2026-12-22');
        today.focus();
        const event = press(today, 'ArrowLeft', { [modifier]: true });
        expect(event.defaultPrevented).toBe(false);
        expect(activeDate()).toBe('2026-12-22');
      },
    );
  });
});
