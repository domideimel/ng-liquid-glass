import { signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { userEvent as nativeEvent } from 'vitest/browser';
import { expectNoA11yViolations } from '../../test/a11y';
import { LgSplitter } from './splitter';

async function renderSplitter(attributes = '', position = 40, dir = 'ltr', height = 200) {
  const model = signal(position);
  const view = await render(
    `<div dir="${dir}" style="width: 600px; height: ${String(height)}px; display: grid">
      <lg-splitter label="Files" [(position)]="model" ${attributes}>
        <nav lgSplitterStart>File list</nav>
        <main lgSplitterEnd>Editor</main>
      </lg-splitter>
    </div>`,
    { imports: [LgSplitter], componentProperties: { model } },
  );
  const separator = screen.getByRole('separator', { name: 'Files' });
  const start = screen.getByText('File list').parentElement!;
  return { ...view, model, separator, start };
}

describe('LgSplitter', () => {
  it('is a focusable separator that controls the start pane and sizes it', async () => {
    const { separator, start } = await renderSplitter();
    expect(separator).toHaveAttribute('tabindex', '0');
    expect(separator).toHaveAttribute('aria-valuenow', '40');
    expect(separator).toHaveAttribute('aria-valuemin', '0');
    expect(separator).toHaveAttribute('aria-valuemax', '100');
    expect(separator).toHaveAttribute('aria-orientation', 'vertical');
    expect(separator).toHaveAttribute('aria-controls', start.id);
    // 40 % of the space next to the 1 px separator.
    expect(Math.round(start.getBoundingClientRect().width)).toBe(240);
    // The 1 px line has a 44 px pointer target.
    expect(getComputedStyle(separator, '::before').width).toBe('44px');
    await expectNoA11yViolations();
  });

  it('moves with the arrow keys, Home/End and collapses with Enter', async () => {
    const user = userEvent.setup();
    const { separator, model, fixture } = await renderSplitter('min="10" max="70" step="10"');
    separator.focus();
    const press = async (key: string) => {
      await user.keyboard(key);
      await fixture.whenStable();
    };
    await press('{ArrowRight}');
    expect(model()).toBe(50);
    await press('{ArrowLeft}{ArrowLeft}');
    expect(model()).toBe(30);
    await press('{End}');
    expect(model()).toBe(70);
    await press('{ArrowRight}');
    expect(model()).toBe(70);
    await press('{Home}');
    expect(model()).toBe(10);
    await press('{End}{ArrowLeft}{Enter}');
    expect(model()).toBe(10);
    await press('{Enter}');
    expect(model()).toBe(60);
    // Another key after collapsing forgets the size to restore.
    await press('{Enter}{ArrowRight}{Home}{Enter}');
    expect(model()).toBe(10);
    await press('{ArrowUp}a');
    expect(model()).toBe(10);
    expect(separator).toHaveAttribute('aria-valuenow', '10');
  });

  it('mirrors the arrow keys right to left, and stacks vertically with up and down', async () => {
    const user = userEvent.setup();
    const rtl = await renderSplitter('', 40, 'rtl');
    rtl.separator.focus();
    await user.keyboard('{ArrowLeft}');
    expect(rtl.model()).toBe(45);
  });

  it('stacks the panes with a vertical orientation', async () => {
    const user = userEvent.setup();
    const { separator, model, start } = await renderSplitter('orientation="vertical"', 25, 'ltr', 400);
    expect(separator).toHaveAttribute('aria-orientation', 'horizontal');
    expect(Math.round(start.getBoundingClientRect().height)).toBe(100);
    separator.focus();
    await user.keyboard('{ArrowDown}');
    expect(model()).toBe(30);
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(model()).toBe(20);
  });

  it('follows the pointer while dragged', async () => {
    const { separator, model, fixture } = await renderSplitter('max="80"');
    const box = separator.getBoundingClientRect();
    const host = separator.parentElement!.getBoundingClientRect();
    separator.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 1, clientX: box.left, clientY: box.top + 10 }),
    );
    expect(separator).toHaveFocus();
    separator.dispatchEvent(
      new PointerEvent('pointermove', { bubbles: true, pointerId: 1, clientX: host.left + host.width * 0.25, clientY: box.top + 10 }),
    );
    await fixture.whenStable();
    expect(model()).toBe(25);
    separator.dispatchEvent(
      new PointerEvent('pointermove', { bubbles: true, pointerId: 1, clientX: host.right + 50, clientY: box.top + 10 }),
    );
    expect(model()).toBe(80);
    separator.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 }));
    separator.dispatchEvent(
      new PointerEvent('pointermove', { bubbles: true, pointerId: 1, clientX: host.left + 10, clientY: box.top + 10 }),
    );
    expect(model()).toBe(80);
    separator.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 2, pointerId: 1, clientX: box.left }));
    separator.dispatchEvent(
      new PointerEvent('pointermove', { bubbles: true, pointerId: 1, clientX: host.left + 10, clientY: box.top + 10 }),
    );
    expect(model()).toBe(80);
  });

  it('drags with a real pointer, mirrored right to left', async () => {
    const { separator, model, fixture } = await renderSplitter('', 50, 'rtl');
    const host = separator.parentElement!.getBoundingClientRect();
    await nativeEvent.dragAndDrop(separator, separator.parentElement!, { targetPosition: { x: Math.round(host.width * 0.2), y: 20 } });
    await fixture.whenStable();
    // 20 % from the left edge is 80 % of the way in a right-to-left layout.
    expect(model()).toBe(80);
  });
});
