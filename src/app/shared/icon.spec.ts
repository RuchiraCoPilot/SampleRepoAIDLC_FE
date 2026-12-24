import { TestBed } from '@angular/core/testing';
import { ICON_NAMES, Icon } from './icon';

describe('Icon', () => {
  it.each([...ICON_NAMES])('renders a hidden svg for "%s"', async (name) => {
    const fixture = TestBed.createComponent(Icon);
    fixture.componentRef.setInput('name', name);
    await fixture.whenStable();
    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.getAttribute('focusable')).toBe('false');
    expect(svg?.children.length).toBeGreaterThan(0);
  });
});
