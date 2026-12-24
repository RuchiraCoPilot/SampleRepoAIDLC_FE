import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Icon } from '../shared/icon';
import { HabitNameError, MAX_HABIT_NAME_LENGTH } from './habit-name';
import { HabitStore } from './habit-store';

function describeError(error: HabitNameError, typedName: string): string {
  switch (error) {
    case 'required':
      return 'Please enter a habit name.';
    case 'duplicate':
      return `You're already tracking "${typedName.trim()}".`;
    case 'too-long':
      return `Habit names can be at most ${MAX_HABIT_NAME_LENGTH} characters.`;
  }
}

@Component({
  selector: 'app-add-habit-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  templateUrl: './add-habit-form.html',
})
export class AddHabitForm {
  private readonly store = inject(HabitStore);
  private readonly nameInput = viewChild.required<ElementRef<HTMLInputElement>>('nameInput');

  protected readonly text = signal('');
  protected readonly errorMessage = signal('');

  focus(): void {
    this.nameInput().nativeElement.focus();
  }

  protected onInput(value: string): void {
    this.text.set(value);
    this.errorMessage.set('');
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    const typedName = this.text();
    const result = this.store.add(typedName);
    if (result.ok) {
      this.text.set('');
      this.errorMessage.set('');
      const input = this.nameInput().nativeElement;
      input.value = '';
      input.focus();
    } else {
      this.errorMessage.set(describeError(result.error, typedName));
    }
  }
}
