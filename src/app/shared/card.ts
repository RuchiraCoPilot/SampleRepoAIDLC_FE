import { ChangeDetectionStrategy, Component } from '@angular/core';

/** A rounded white (or dark) panel that holds a block of page content. */
@Component({
  selector: 'app-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block rounded-2xl bg-card p-4 shadow-sm sm:p-5' },
  template: '<ng-content />',
})
export class Card {}
