import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Habit } from './habit';

function formatDays(count: number): string {
  return count === 1 ? '1 day' : `${count} days`;
}

@Component({
  selector: 'app-habit-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './habit-row.html',
})
export class HabitRow {
  readonly habit = input.required<Habit>();
  readonly isDone = input.required<boolean>();
  readonly doneChange = output<boolean>();
  readonly deleteConfirmed = output<void>();
  protected readonly isConfirming = signal(false);
  protected readonly streakText = computed(() => {
    const { current, longest } = this.habit().streak;
    return `Current streak: ${formatDays(current)} · Longest: ${formatDays(longest)}`;
  });

  private readonly deleteButton = viewChild<ElementRef<HTMLButtonElement>>('deleteButton');
  private readonly noButton = viewChild<ElementRef<HTMLButtonElement>>('noButton');
  private readonly injector = inject(Injector);

  protected startDelete(): void {
    this.isConfirming.set(true);
    afterNextRender(() => this.noButton()?.nativeElement.focus(), {
      injector: this.injector,
    });
  }

  protected confirmDelete(): void {
    this.deleteConfirmed.emit();
  }

  protected cancelDelete(): void {
    this.isConfirming.set(false);
    afterNextRender(() => this.deleteButton()?.nativeElement.focus(), {
      injector: this.injector,
    });
  }
}
