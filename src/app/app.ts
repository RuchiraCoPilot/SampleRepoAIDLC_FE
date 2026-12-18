import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HabitsPage } from './habits/habits-page';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HabitsPage],
  template: '<app-habits-page />',
})
export class App {}
