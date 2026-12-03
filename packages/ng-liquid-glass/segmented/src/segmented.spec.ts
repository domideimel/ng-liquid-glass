import { signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../../test/a11y';
import { LgSegment, LgSegmented, LgToggle } from './segmented';

describe('LgSegmented', () => {
  it('is a native radio group with arrow-key selection', async () => {
    await render(
      `
        <fieldset lgSegmented>
          <legend>View</legend>
          <label lgSegment><input type="radio" name="view" value="list" checked /> List</label>
          <label lgSegment><input type="radio" name="view" value="grid" /> Grid</label>
          <label lgSegment><input type="radio" name="view" value="board" disabled /> Board</label>
        </fieldset>
      `,
      { imports: [LgSegmented, LgSegment] },
    );
    expect(screen.getByRole('group', { name: 'View' })).toBeInTheDocument();
    const list = screen.getByRole('radio', { name: 'List' });
    expect(list).toBeChecked();
    list.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Grid' })).toBeChecked();
    const grid = screen.getByText('Grid').closest('label') as HTMLElement;
    expect(grid).toHaveClass('has-checked:bg-lg-surface', 'has-checked:border-lg-control-border');
    // The selected segment is outlined (≥ 3:1 against the track, WCAG 1.4.11); the others aren't.
    const listLabel = screen.getByText('List').closest('label') as HTMLElement;
    expect(getComputedStyle(grid).borderTopColor).not.toBe(getComputedStyle(listLabel).borderTopColor);
    await expectNoA11yViolations();
  });

  it('makes the transparent radio cover its segment, so it is the visible pointer target', async () => {
    await render(`<fieldset lgSegmented><legend>Mode</legend><label lgSegment><input type="radio" name="m" /> Encode</label></fieldset>`, {
      imports: [LgSegmented, LgSegment],
    });
    const radio = screen.getByRole('radio', { name: 'Encode' });
    const label = radio.closest('label') as HTMLElement;
    const r = radio.getBoundingClientRect();
    const l = label.getBoundingClientRect();
    expect(getComputedStyle(radio).opacity).toBe('0');
    // It fills the segment inside its 1 px border.
    expect(l.width - r.width).toBeLessThanOrEqual(2);
    expect(l.height - r.height).toBeLessThanOrEqual(2);
    expect(document.elementFromPoint(l.left + l.width / 2, l.top + l.height / 2)).toBe(radio);
    await userEvent.click(radio);
    expect(radio).toBeChecked();
  });

  it('lets compact density lower the side padding', async () => {
    await render(
      `
        <fieldset lgSegmented><legend>Roomy</legend><label lgSegment><input type="radio" name="a" /> Roomy</label></fieldset>
        <fieldset lgSegmented data-density="compact"><legend>Dense</legend><label lgSegment><input type="radio" name="b" /> Dense</label></fieldset>
      `,
      { imports: [LgSegmented, LgSegment] },
    );
    expect(getComputedStyle(screen.getByText('Roomy', { selector: 'label' })).paddingInlineStart).toBe('16px');
    expect(getComputedStyle(screen.getByText('Dense', { selector: 'label' })).paddingInlineStart).toBe('8px');
  });
});

describe('LgSegmented fill', () => {
  const segments = (legend: string) =>
    [...screen.getByRole('group', { name: legend }).querySelectorAll('label')].map((label) => label.getBoundingClientRect());

  it('fills its container with equal segments in one row', async () => {
    await render(
      `
        <div style="width: 480px">
          <fieldset lgSegmented fill>
            <legend>Sort</legend>
            <label lgSegment><input type="radio" name="s" checked /> A</label>
            <label lgSegment><input type="radio" name="s" /> A much longer label</label>
            <label lgSegment><input type="radio" name="s" /> C</label>
          </fieldset>
        </div>
      `,
      { imports: [LgSegmented, LgSegment] },
    );
    const group = screen.getByRole('group', { name: 'Sort' });
    expect(group.getBoundingClientRect().width).toBe(480);
    const rects = segments('Sort');
    const widths = rects.map((r) => r.width);
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1);
    expect(new Set(rects.map((r) => r.top)).size).toBe(1);
    expect(group.style.getPropertyValue('--lg-segmented-stack')).toBe('');
    await expectNoA11yViolations();
  });

  it('stacks the segments in one column below stackBelow, and keeps one row above it', async () => {
    const width = signal(200);
    const { fixture } = await render(
      `
        <div [style.width.px]="width()">
          <fieldset lgSegmented fill stackBelow="20rem">
            <legend>Size</legend>
            <label lgSegment><input type="radio" name="z" checked /> Small</label>
            <label lgSegment><input type="radio" name="z" /> Medium</label>
            <label lgSegment><input type="radio" name="z" /> Large</label>
          </fieldset>
        </div>
      `,
      { imports: [LgSegmented, LgSegment], componentProperties: { width } },
    );
    let rects = segments('Size');
    expect(new Set(rects.map((r) => r.left)).size).toBe(1);
    const tops = rects.map((r) => r.top);
    expect(new Set(tops).size).toBe(3);
    expect(tops).toEqual([...tops].sort((x, y) => x - y));
    // Every target stays at least 44 px high when stacked.
    for (const rect of rects) expect(rect.height).toBeGreaterThanOrEqual(44);

    width.set(400);
    fixture.detectChanges();
    await fixture.whenStable();
    rects = segments('Size');
    expect(new Set(rects.map((r) => r.top)).size).toBe(1);
  });

  it('ignores stackBelow without fill', async () => {
    await render(
      `<fieldset lgSegmented stackBelow="20rem"><legend>Plain</legend><label lgSegment><input type="radio" name="p" /> One</label></fieldset>`,
      { imports: [LgSegmented, LgSegment] },
    );
    const group = screen.getByRole('group', { name: 'Plain' });
    expect(getComputedStyle(group).display).toBe('inline-flex');
    expect(group.style.getPropertyValue('--lg-segmented-stack')).toBe('');
  });
});

describe('LgToggle', () => {
  it('toggles aria-pressed and updates its model', async () => {
    const bold = signal(false);
    await render(`<button lgToggle [(pressed)]="bold">Bold</button>`, { imports: [LgToggle], componentProperties: { bold } });
    const button = screen.getByRole('button', { name: 'Bold' });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(button).toHaveAttribute('type', 'button');
    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(bold()).toBe(true);
    await userEvent.keyboard('{Enter}');
    expect(bold()).toBe(false);
    await expectNoA11yViolations();
  });
});
