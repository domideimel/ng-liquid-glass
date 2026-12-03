import { PLATFORM_ID, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../../test/a11y';
import { LgTheme, LgThemeSwitcher, provideLgTheme } from './theme';

describe('LgThemeSwitcher', () => {
  afterEach(() => {
    localStorage.removeItem('lg-theme');
    document.documentElement.removeAttribute('data-theme');
  });

  it('sets data-theme, remembers the choice and clears it for system', async () => {
    await render(LgThemeSwitcher);
    expect(screen.getByRole('group', { name: 'Theme' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'System' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'System' }).closest('label')).toHaveClass('has-checked:border-lg-control-border');
    await userEvent.click(screen.getByRole('radio', { name: 'Dark' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(localStorage.getItem('lg-theme')).toBe('dark');
    await userEvent.keyboard('{ArrowLeft}');
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
    await userEvent.click(screen.getByRole('radio', { name: 'System' }));
    expect(document.documentElement).not.toHaveAttribute('data-theme');
    expect(localStorage.getItem('lg-theme')).toBeNull();
    await expectNoA11yViolations();
  });

  it('fills its container, drops the icons when narrow and stacks below stackBelow', async () => {
    const width = signal(480);
    const { fixture } = await render(`<div [style.width.px]="width()"><lg-theme-switcher fill stackBelow="12rem" /></div>`, {
      imports: [LgThemeSwitcher],
      componentProperties: { width },
    });
    const group = screen.getByRole('group', { name: 'Theme' });
    const labels = () => [...group.querySelectorAll('label')].map((label) => label.getBoundingClientRect());
    const iconsShown = () => [...group.querySelectorAll('svg')].map((svg) => getComputedStyle(svg).display !== 'none');
    const settle = async (px: number) => {
      width.set(px);
      fixture.detectChanges();
      await fixture.whenStable();
    };

    expect(group.getBoundingClientRect().width).toBe(480);
    let rects = labels();
    const widths = rects.map((r) => r.width);
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1);
    expect(new Set(rects.map((r) => r.top)).size).toBe(1);
    expect(iconsShown()).toEqual([true, true, true]);

    // Narrower than 20rem: one row without icons.
    await settle(260);
    expect(iconsShown()).toEqual([false, false, false]);
    expect(new Set(labels().map((r) => r.top)).size).toBe(1);

    // Narrower than stackBelow: one column.
    await settle(160);
    rects = labels();
    expect(new Set(rects.map((r) => r.left)).size).toBe(1);
    expect(new Set(rects.map((r) => r.top)).size).toBe(3);
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it('keeps its icons and inline size without fill', async () => {
    await render(`<div class="@container" style="width: 200px"><lg-theme-switcher /></div>`, { imports: [LgThemeSwitcher] });
    const group = screen.getByRole('group', { name: 'Theme' });
    expect(getComputedStyle(group).display).toBe('inline-flex');
    expect([...group.querySelectorAll('svg')].every((svg) => getComputedStyle(svg).display !== 'none')).toBe(true);
  });

  it('restores the stored choice', async () => {
    localStorage.setItem('lg-theme', 'light');
    await render(LgThemeSwitcher);
    expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked();
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  });

  it('ignores storage on the server', () => {
    localStorage.setItem('lg-theme', 'dark');
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const theme = TestBed.inject(LgTheme);
    expect(theme.mode()).toBe('system');
    theme.set('light');
    expect(localStorage.getItem('lg-theme')).toBe('dark');
  });

  it('survives unavailable storage', () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    const theme = TestBed.inject(LgTheme);
    expect(theme.mode()).toBe('system');
    theme.set('dark');
    expect(theme.mode()).toBe('dark');
    getItem.mockRestore();
    setItem.mockRestore();
  });

  it('keeps <meta name="theme-color"> in sync with the background when enabled', () => {
    document.querySelector('meta[name="theme-color"]')?.remove();
    TestBed.configureTestingModule({ providers: [provideLgTheme({ syncThemeColor: true })] });
    const theme = TestBed.inject(LgTheme);
    const meta = () => document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content;
    theme.set('light');
    expect(meta()).toBe('rgb(255, 255, 255)');
    theme.set('dark');
    expect(meta()).toBe('rgb(9, 9, 11)');
    document.querySelector('meta[name="theme-color"]')?.remove();
  });

  it('leaves the theme-color meta tag alone by default', () => {
    document.querySelector('meta[name="theme-color"]')?.remove();
    TestBed.inject(LgTheme).set('dark');
    expect(document.querySelector('meta[name="theme-color"]')).toBeNull();
  });
});
