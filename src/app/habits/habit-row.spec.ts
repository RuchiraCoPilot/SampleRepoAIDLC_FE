import { TestBed, ComponentFixture } from '@angular/core/testing';
import { HabitRow } from './habit-row';
import { Habit } from './habit';

const HABIT: Habit = { id: 'h1', name: 'Drink water', createdAt: '2026-12-01T08:00:00.000Z' };

async function createRow(habit: Habit = HABIT): Promise<ComponentFixture<HabitRow>> {
  const fixture = TestBed.createComponent(HabitRow);
  fixture.componentRef.setInput('habit', habit);
  await fixture.whenStable();
  return fixture;
}

function button(fixture: ComponentFixture<HabitRow>, label: string): HTMLButtonElement | undefined {
  const buttons: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
  return buttons.find((candidate) => candidate.textContent?.trim() === label);
}

describe('HabitRow', () => {
  it('shows the name and a Delete button, with no prompt', async () => {
    const fixture = await createRow();
    expect(fixture.nativeElement.textContent).toContain('Drink water');
    expect(button(fixture, 'Delete')).toBeDefined();
    expect(button(fixture, 'Yes')).toBeUndefined();
  });

  it('asks for confirmation after Delete', async () => {
    const fixture = await createRow();
    button(fixture, 'Delete')!.click();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Delete "Drink water"?');
    expect(button(fixture, 'Yes')).toBeDefined();
    expect(button(fixture, 'No')).toBeDefined();
    expect(button(fixture, 'Delete')).toBeUndefined();
  });

  it('moves focus to No when the prompt appears', async () => {
    const fixture = await createRow();
    document.body.appendChild(fixture.nativeElement);
    button(fixture, 'Delete')!.focus();
    button(fixture, 'Delete')!.click();
    await fixture.whenStable();
    expect(document.activeElement).toBe(button(fixture, 'No'));
  });

  it('emits deleteConfirmed once on Yes', async () => {
    const fixture = await createRow();
    const emitted = vi.fn();
    fixture.componentInstance.deleteConfirmed.subscribe(emitted);
    button(fixture, 'Delete')!.click();
    await fixture.whenStable();
    button(fixture, 'Yes')!.click();
    expect(emitted).toHaveBeenCalledOnce();
  });

  it('on No hides the prompt, emits nothing and focuses Delete', async () => {
    const fixture = await createRow();
    const emitted = vi.fn();
    fixture.componentInstance.deleteConfirmed.subscribe(emitted);
    button(fixture, 'Delete')!.click();
    await fixture.whenStable();
    button(fixture, 'No')!.click();
    await fixture.whenStable();
    expect(button(fixture, 'Yes')).toBeUndefined();
    expect(emitted).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(button(fixture, 'Delete'));
  });

  it('shows a name containing HTML as plain text', async () => {
    const fixture = await createRow({ ...HABIT, name: '<b>bold</b>' });
    expect(fixture.nativeElement.textContent).toContain('<b>bold</b>');
    expect(fixture.nativeElement.querySelector('b')).toBeNull();
  });
});
