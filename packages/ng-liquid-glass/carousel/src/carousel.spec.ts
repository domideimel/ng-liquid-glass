import { signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../../test/a11y';
import { LgCarousel, LgSlide } from './carousel';

async function renderCarousel(attributes = '', index = 0) {
  const model = signal(index);
  const view = await render(
    `
      <lg-carousel label="New arrivals" [(index)]="model" ${attributes}>
        <div lgSlide><p>Lamp</p></div>
        <div lgSlide><p>Chair</p></div>
        <div lgSlide><p>Table</p></div>
      </lg-carousel>
      <button type="button">Outside</button>
    `,
    { imports: [LgCarousel, LgSlide], componentProperties: { model } },
  );
  const region = screen.getByRole('region', { name: 'New arrivals' });
  return { ...view, model, region };
}

describe('LgCarousel', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('is a named carousel region showing one slide, with named slides and controls', async () => {
    const { region } = await renderCarousel();
    expect(region).toHaveAttribute('aria-roledescription', 'carousel');
    const slide = screen.getByRole('group', { name: '1 of 3' });
    expect(slide).toHaveAttribute('aria-roledescription', 'slide');
    expect(slide).toHaveTextContent('Lamp');
    // The other slides are hidden, also from assistive technology.
    expect(screen.getByText('Chair')).not.toBeVisible();
    expect(screen.queryByRole('group', { name: '2 of 3' })).toBeNull();
    expect(screen.getByRole('button', { name: '1 of 3' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button', { name: '2 of 3' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('button', { name: '2 of 3' })).toHaveAttribute('aria-controls', screen.getByText('Chair').parentElement!.id);
    // No rotation by default: no Stop button, and changes are announced.
    expect(screen.queryByRole('button', { name: /slide show/ })).toBeNull();
    expect(slide.parentElement).toHaveAttribute('aria-live', 'polite');
    await expectNoA11yViolations();
  });

  it('moves with previous/next (wrapping around) and the slide buttons', async () => {
    const user = userEvent.setup();
    const { model, fixture } = await renderCarousel();
    await user.click(screen.getByRole('button', { name: 'Next slide' }));
    await fixture.whenStable();
    expect(screen.getByRole('group', { name: '2 of 3' })).toHaveTextContent('Chair');
    expect(model()).toBe(1);
    await user.click(screen.getByRole('button', { name: 'Previous slide' }));
    await user.click(screen.getByRole('button', { name: 'Previous slide' }));
    await fixture.whenStable();
    expect(screen.getByRole('group', { name: '3 of 3' })).toHaveTextContent('Table');
    await user.click(screen.getByRole('button', { name: 'Next slide' }));
    await fixture.whenStable();
    expect(model()).toBe(0);
    await user.click(screen.getByRole('button', { name: '2 of 3' }));
    await fixture.whenStable();
    expect(screen.getByRole('button', { name: '2 of 3' })).toHaveAttribute('aria-current', 'true');
  });

  it('follows its index from outside, kept within the slides', async () => {
    const { model, fixture } = await renderCarousel('', 4);
    expect(screen.getByRole('group', { name: '2 of 3' })).toBeVisible();
    model.set(-1);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(screen.getByRole('group', { name: '3 of 3' })).toBeVisible();
  });

  it('rotates only with autoplay, pauses on hover and focus, and stops for good on Stop', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const { model, region, fixture } = await renderCarousel('autoplay="1000"');
    const stop = screen.getByRole('button', { name: 'Stop slide show' });
    expect(region.querySelector('[aria-live]')).toHaveAttribute('aria-live', 'off');
    vi.advanceTimersByTime(1000);
    expect(model()).toBe(1);

    region.dispatchEvent(new MouseEvent('mouseenter'));
    await fixture.whenStable();
    vi.advanceTimersByTime(3000);
    expect(model()).toBe(1);
    region.dispatchEvent(new MouseEvent('mouseleave'));
    await fixture.whenStable();
    vi.advanceTimersByTime(1000);
    expect(model()).toBe(2);

    // Keyboard focus inside pauses; leaving resumes.
    stop.focus();
    await fixture.whenStable();
    vi.advanceTimersByTime(3000);
    expect(model()).toBe(2);
    screen.getByRole('button', { name: 'Outside' }).focus();
    await fixture.whenStable();
    vi.advanceTimersByTime(1000);
    expect(model()).toBe(0);

    stop.click();
    await fixture.whenStable();
    expect(screen.getByRole('button', { name: 'Start slide show' })).toBeInTheDocument();
    screen.getByRole('button', { name: 'Outside' }).focus();
    vi.advanceTimersByTime(5000);
    expect(model()).toBe(0);
    expect(region.querySelector('[aria-live]')).toHaveAttribute('aria-live', 'polite');

    // Starting it by hand moves at once, though focus is on the button.
    screen.getByRole('button', { name: 'Start slide show' }).click();
    await fixture.whenStable();
    vi.advanceTimersByTime(1000);
    expect(model()).toBe(1);
    fixture.destroy();
  });

  it("doesn't start rotating for users who prefer reduced motion", async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
    const { model } = await renderCarousel('autoplay="1000"');
    expect(screen.getByRole('button', { name: 'Start slide show' })).toBeInTheDocument();
    vi.advanceTimersByTime(5000);
    expect(model()).toBe(0);
  });
});
