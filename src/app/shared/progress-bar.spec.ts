import { TestBed } from '@angular/core/testing';
import { ProgressBar } from './progress-bar';

async function render(value: number, max: number) {
  const fixture = TestBed.createComponent(ProgressBar);
  fixture.componentRef.setInput('value', value);
  fixture.componentRef.setInput('max', max);
  fixture.componentRef.setInput('label', `${value} of ${max} habits done today`);
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  return {
    bar: root.querySelector('[role="progressbar"]') as HTMLElement,
    fill: root.querySelector('[role="progressbar"] > div') as HTMLElement,
  };
}

describe('ProgressBar', () => {
  it('exposes its numbers and a readable label', async () => {
    const { bar } = await render(2, 3);
    expect(bar.getAttribute('aria-valuemin')).toBe('0');
    expect(bar.getAttribute('aria-valuemax')).toBe('3');
    expect(bar.getAttribute('aria-valuenow')).toBe('2');
    expect(bar.getAttribute('aria-valuetext')).toBe('2 of 3 habits done today');
  });

  it.each([
    [0, 4, '0%'],
    [2, 4, '50%'],
    [4, 4, '100%'],
    [9, 4, '100%'],
    [1, 0, '0%'],
  ])('fills %i of %i to %s', async (value, max, width) => {
    const { fill } = await render(value, max);
    expect(fill.style.width).toBe(width);
  });
});
