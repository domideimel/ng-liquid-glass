import { signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../../test/a11y';
import { LgDisclosure, LgDisclosurePanel } from './disclosure';

async function renderDisclosure(expanded = false) {
  const open = signal(expanded);
  const view = await render(
    `
      <button type="button" [lgDisclosure]="panel">Shipping details</button>
      <lg-disclosure-panel #panel [(expanded)]="open">
        <p>Ships in 2 days.</p>
        <a href="#tracking">Track a parcel</a>
      </lg-disclosure-panel>
      <button type="button">After</button>
    `,
    { imports: [LgDisclosure, LgDisclosurePanel], componentProperties: { open } },
  );
  const button = screen.getByRole('button', { name: 'Shipping details' });
  const panel = view.container.querySelector<HTMLElement>('lg-disclosure-panel')!;
  return { ...view, open, button, panel };
}

describe('LgDisclosure', () => {
  it('controls its panel with aria-expanded and aria-controls', async () => {
    const user = userEvent.setup();
    const { button, panel, open, fixture } = await renderDisclosure();
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('data-lg-disclosure');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveAttribute('aria-controls', panel.id);
    expect(panel.id).toMatch(/^lg-disclosure/);

    await user.click(button);
    await fixture.whenStable();
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(open()).toBe(true);
    await expect.poll(() => getComputedStyle(screen.getByText('Ships in 2 days.')).visibility).toBe('visible');
    await expectNoA11yViolations();

    button.focus();
    await user.keyboard('{Enter}');
    await fixture.whenStable();
    expect(button).toHaveAttribute('aria-expanded', 'false');
    await user.keyboard(' ');
    await fixture.whenStable();
    expect(button).toHaveAttribute('aria-expanded', 'true');
  });

  it('hides collapsed content from the tab order and assistive technology', async () => {
    const user = userEvent.setup();
    const { button } = await renderDisclosure();
    // Collapsed: no height, and the link inside can't be reached.
    await expect.poll(() => getComputedStyle(screen.getByText('Ships in 2 days.')).visibility).toBe('hidden');
    expect(screen.queryByRole('link', { name: 'Track a parcel' })).toBeNull();
    button.focus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('opens and closes from outside, animating the height', async () => {
    const user = userEvent.setup();
    const { button, panel, open, fixture } = await renderDisclosure();
    expect(panel.getBoundingClientRect().height).toBe(0);
    expect(panel).toHaveClass('motion-reduce:transition-none');

    open.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect.poll(() => panel.getBoundingClientRect().height).toBeGreaterThan(20);
    button.focus();
    await user.tab();
    expect(screen.getByRole('link', { name: 'Track a parcel' })).toHaveFocus();

    open.set(false);
    fixture.detectChanges();
    await fixture.whenStable();
    await expect.poll(() => panel.getBoundingClientRect().height).toBe(0);
  });

  it('starts expanded when asked', async () => {
    const { button } = await renderDisclosure(true);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Track a parcel' })).toBeVisible();
  });
});
