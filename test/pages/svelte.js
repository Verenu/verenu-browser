import { mount } from 'svelte';
import Box from './Box.svelte';
import { composer, model } from './shell.js';
const box = mount(Box, { target: composer() });
model(() => box.get(), (t) => box.set(t));
