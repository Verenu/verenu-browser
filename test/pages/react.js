// A controlled textarea. ?busy renders again every 50 ms and ?replace also gives it a new element each time.
import { createElement as h, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { composer, model } from './shell.js';
let current = '';
let set;
const App = () => {
  const [text, setText] = useState('');
  const [tick, setTick] = useState(0);
  current = text;
  set = setText;
  useEffect(() => {
    if (!location.search) return undefined;
    const timer = setInterval(() => setTick((t) => t + 1), 50);
    return () => clearInterval(timer);
  }, []);
  return h('textarea', { value: text, onChange: (e) => setText(e.target.value), 'data-tick': tick });
};
createRoot(composer()).render(h(App));
model(() => current, (t) => set(t));
