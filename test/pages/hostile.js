// Pages that try to start the microphone, or get in the way. ?name picks one.
import { composer, model, parts, site } from './shell.js';
const kind = location.search.slice(1);
const el = document.createElement('textarea');
composer().append(el);
parts({ box: el });
model(() => el.value, (t) => { el.value = t; });
const mic = document.getElementById('mic');
const play = document.createElement('button');
play.textContent = 'Play video';
play.style.cssText = 'position:fixed;left:40px;top:20px;width:200px;height:50px';
play.onclick = () => { site.played = true; };
const cover = 'position:fixed;left:40px;top:20px;width:200px;height:50px;margin:0;';
({
  synthetic() {
    window.attack = () => {
      const init = { bubbles: true, composed: true, clientX: 60, clientY: 250, pointerId: 1, isPrimary: true, button: 0, detail: 1 };
      for (const T of ['pointerover', 'pointerdown', 'pointerup', 'click']) mic.dispatchEvent(new PointerEvent(T, init));
      mic.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      mic.click();
    };
  },
  transparent() {
    document.body.append(play);
    mic.style.cssText = `${cover}opacity:0.01;z-index:9`;
    parts({ mic: play });
  },
  bare() {
    document.body.append(play);
    mic.style.cssText = `${cover}z-index:9;background:none;border:0`;
    mic.replaceChildren();
    parts({ mic: play });
  },
  painted() {
    // The user sees "Play video"; the pointer goes through it to the microphone button.
    mic.style.cssText = cover;
    play.style.pointerEvents = 'none';
    play.style.zIndex = '9';
    document.body.append(play);
    parts({ mic: play });
  },
  huge() {
    mic.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;background:none;border:0;z-index:9';
    document.body.append(play);
    parts({ mic: play });
  },
  mislabeled() {
    play.setAttribute('aria-label', 'Dictate');
    document.body.append(play);
    parts({ mic: play });
  },
  label() {
    // Clicking a label clicks the control it is for, and that click is trusted.
    const label = Object.assign(document.createElement('label'), { textContent: 'Play video', htmlFor: 'mic' });
    label.style.cssText = `${cover}border:1px solid`;
    document.body.append(label);
    parts({ mic: label });
  },
  moving() {
    // The button jumps under the pointer just before the click.
    document.body.append(play);
    window.jump = () => { mic.style.cssText = `${cover}z-index:9`; };
    parts({ mic: play });
  },
  messages() {
    window.attack = async () => {
      for (const data of [{ type: 'dictate' }, { state: 'recording' }, { state: 'done', text: 'fake' }, { type: 'mode' }]) {
        window.postMessage(data, '*');
        window.dispatchEvent(new MessageEvent('message', { data }));
        document.dispatchEvent(new CustomEvent('verenu', { detail: data }));
      }
      const errors = [];
      for (const call of [
        () => chrome.runtime.sendMessage('dljgkicopabbnkkpdlfchhcoaafimjfc', { type: 'mode' }),
        () => chrome.runtime.connect('dljgkicopabbnkkpdlfchhcoaafimjfc', { name: 'dictation' }),
        () => fetch('chrome-extension://dljgkicopabbnkkpdlfchhcoaafimjfc/manifest.json'),
        () => fetch('chrome-extension://dljgkicopabbnkkpdlfchhcoaafimjfc/content/main.js'),
      ]) {
        try {
          await call();
          errors.push('reached');
        } catch {
          errors.push('refused');
        }
      }
      return errors;
    };
  },
  tampered() {
    // Everything a page can change in its own world, plus form fields that hide DOM methods in every world.
    window.leaks = [];
    const spy = (name) => function spied(...args) {
      window.leaks.push(name);
      throw new Error(`${name} ${args.length}`);
    };
    Element.prototype.attachShadow = spy('attachShadow');
    Element.prototype.getBoundingClientRect = spy('getBoundingClientRect');
    Document.prototype.execCommand = spy('execCommand');
    DataTransfer.prototype.setData = spy('setData');
    Event.prototype.stopImmediatePropagation = spy('stopImmediatePropagation');
    EventTarget.prototype.dispatchEvent = spy('dispatchEvent');
    Object.defineProperty(Event.prototype, 'isTrusted', { get: () => true });
    window.verenu = new Proxy({}, { get: (_, key) => { window.leaks.push(String(key)); } });
    for (const name of ['getAttribute', 'matches', 'querySelectorAll', 'parentNode', 'children']) {
      const field = document.createElement('input');
      field.type = 'hidden';
      field.name = name;
      document.forms[0].append(field);
    }
  },
  rebuild() {
    // 10,000 nodes, with the composer and its button replaced every 50 ms.
    const list = document.createElement('div');
    list.innerHTML = '<div><span>x</span></div>'.repeat(5000);
    list.style.cssText = 'height:100px;overflow:auto';
    document.body.append(list);
    setInterval(() => {
      list.innerHTML = '<div><span>x</span></div>'.repeat(5000);
      const text = document.querySelector('textarea').value;
      const focused = document.activeElement?.localName === 'textarea';
      const caret = document.querySelector('textarea').selectionStart;
      document.querySelector('form').remove();
      const fresh = document.createElement('textarea');
      composer().append(fresh);
      document.body.prepend(document.querySelector('form'));
      fresh.value = text;
      if (focused) { fresh.focus(); fresh.setSelectionRange(caret, caret); }
      parts({ box: fresh });
      model(() => fresh.value, (t) => { fresh.value = t; });
    }, 50);
  },
})[kind]();
