import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Card } from './card';

@Component({ imports: [Card], template: '<app-card><p>Inside</p></app-card>' })
class Host {}

describe('Card', () => {
  it('shows its content in a rounded card', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const card = (fixture.nativeElement as HTMLElement).querySelector('app-card') as HTMLElement;
    expect(card.textContent).toContain('Inside');
    expect(card.classList).toContain('rounded-2xl');
    expect(card.classList).toContain('bg-card');
  });
});
