import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Habit } from './habit';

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
