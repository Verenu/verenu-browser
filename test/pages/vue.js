import { createApp, h, ref } from 'vue';
import { composer, model } from './shell.js';
const text = ref('');
createApp({ render: () => h('textarea', { value: text.value, onInput: (e) => { text.value = e.target.value; } }) }).mount(composer());
model(() => text.value, (t) => { text.value = t; });
