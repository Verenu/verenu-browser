// What the content scripts share. They are classic scripts in one isolated
// world, so they meet on a global that only the extension can see.
interface SiteRule { button?: string; ignore?: string; box?: string }

interface Facts {
  /** accessible name */ label: string;
  /** visible text */ text?: string;
  /** ids, classes, test ids, icon names */ ids?: string;
  /** has a known microphone drawing */ icon?: boolean;
  /** is an on/off switch */ toggle?: boolean;
  /** sits next to call controls */ inCall?: boolean;
}

/** Keys as on the keyboard, by `KeyboardEvent.code`. */
interface Shortcut { code: string; ctrl: boolean; alt: boolean; shift: boolean; meta: boolean }

interface FieldFacts {
  /** a one-line input */ line: boolean;
  type?: string; autocomplete?: string; inputMode?: string; maxLength?: number; role?: string;
  /** name, id, labels and placeholder */ names?: string[];
}

interface RememberedBox { range: Range | null; current(): HTMLElement | null }

declare var verenu: {
  running?: boolean;
  rules: Record<'DICTATE' | 'MICROPHONE' | 'START' | 'HOLD' | 'NEVER' | 'CALL_CONTROLS' | 'DICTATE_IDS' | 'MIC_IDS' | 'NEVER_IDS' | 'ICON_TEXT' | 'ICON_PATHS', string[]>
    & { SITES: Record<string, SiteRule> };
  detect: {
    judge(facts: Facts): boolean;
    buttonFrom(start: Element | null): Element | null;
    buttonsNear(box: Element): Element[];
    deepestAt(el: Element | null, x: number, y: number): Element | null;
    isHold(button: Element): boolean;
    isOnTop(button: Element, x: number, y: number, touch: boolean): boolean;
    isVague(button: Element): boolean;
    isVisible(button: Element): boolean;
    opacityOf(el: Element): number;
    parent(node: Node): Node | null;
    shadowOf(el: Element): ShadowRoot | null;
    siteRule(): SiteRule;
  };
  fields: {
    takesText(facts: FieldFacts): boolean;
    wantsMic(box: HTMLElement): boolean;
    isToolbarField(box: HTMLElement): boolean;
  };
  boxes: {
    isUsable(box: HTMLElement): boolean;
    boxFor(button: Element): HTMLElement | null;
    focused(): HTMLElement | null;
    rememberFocus(): void;
    remember(box: HTMLElement, button: Element | null): RememberedBox;
    collect(root: ParentNode): Set<HTMLElement>;
    topDocument(): Document;
    frameOf(box: Element): Element;
    rectOf(el: Element): DOMRect;
    selectionOf(box: HTMLElement): Selection | null;
    rangeIn(box: HTMLElement): Range | null;
  };
  insert: {
    insert(box: HTMLElement, text: string, saved: Range | null): Promise<boolean>;
    spaced(text: string, before: string, after: string): string;
    pieces(text: string): string[];
  };
  indicator: {
    show(options: { anchor: () => DOMRect; text: string; actions?: Array<[string, () => void]> }): void;
    hide(): void;
    attach(css: string): { host: HTMLElement; root: ShadowRoot };
    owns(el: Element): boolean;
  };
  mic: {
    configure(settings: { mic: boolean; hint: string }): void;
    update(delay?: number): void;
    reposition(): void;
    remove(): void;
    isDeliberate(): boolean;
    setPhase(phase: 'recording' | 'busy' | ''): void;
    owns(el: Element): boolean;
    readonly button: HTMLElement | null;
    readonly box: HTMLElement | null;
  };
  keys: {
    from(event: KeyboardEvent): Shortcut;
    matches(shortcut: Shortcut | null, event: KeyboardEvent): boolean;
    isAllowed(event: KeyboardEvent): boolean;
    label(shortcut: Shortcut, key?: string): string;
  };
  /** For scripts of this extension in frames of the same origin. */
  toggle(): void;
  wake(): void;
  /** '' when nothing runs */ phase(): string;
};
