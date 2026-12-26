import '@angular/compiler';
import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { composer, model } from './shell.js';
const control = new FormControl('');
class App { control = control; }
composer().append(document.createElement('app-root'));
await bootstrapApplication(
  Component({ selector: 'app-root', imports: [ReactiveFormsModule], template: '<textarea [formControl]="control"></textarea>' })(App) ?? App,
  { providers: [provideZonelessChangeDetection()] },
);
model(() => control.value, (t) => control.setValue(t));
