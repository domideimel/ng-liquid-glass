import { Component, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { LgFormField, LgHint, LgLabel } from '@domideimel/ng-liquid-glass/forms';
import { LgListbox } from '@domideimel/ng-liquid-glass/listbox';

interface Region {
  name: string;
  location: string;
}

@Component({
  selector: 'docs-listbox-demo',
  imports: [FormField, LgFormField, LgHint, LgLabel, LgListbox],
  template: `
    <lg-form-field class="max-w-sm">
      <label lgLabel>Region</label>
      <lg-hint>Where your data is stored.</lg-hint>
      <lg-listbox [options]="regions" [displayWith]="name" [describeWith]="location" [formField]="project.region" />
    </lg-form-field>
    <p class="mt-3 mb-0">Selected: {{ project.region().value()?.name ?? 'none' }}</p>
  `,
})
export class ListboxDemo {
  protected readonly regions: Region[] = [
    { name: 'eu-central', location: 'Frankfurt' },
    { name: 'eu-west', location: 'Dublin' },
    { name: 'us-east', location: 'Virginia' },
    { name: 'ap-south', location: 'Mumbai' },
  ];
  protected readonly name = (region: Region): string => region.name;
  protected readonly location = (region: Region): string => region.location;
  protected readonly project = form(signal<{ region: Region | null }>({ region: null }), (path) => {
    required(path.region, { message: 'Choose a region' });
  });
}
