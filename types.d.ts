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

interface RememberedBox { range: Range | null; current(): HTMLElement | null }

declare var verenu: {
  running?: boolean;
  rules: Record<'DICTATE' | 'MICROPHONE' | 'START' | 'NEVER' | 'CALL_CONTROLS' | 'DICTATE_IDS' | 'MIC_IDS' | 'NEVER_IDS' | 'ICON_TEXT' | 'ICON_PATHS', string[]>
    & { SITES: Record<string, SiteRule> };
  detect: {
    judge(facts: Facts): boolean;
    buttonFrom(start: Element | null): Element | null;
    deepestAt(el: Element | null, x: number, y: number): Element | null;
    isOnTop(button: Element, x: number, y: number, touch: boolean): boolean;
    isVague(button: Element): boolean;
    isVisible(button: Element): boolean;
    parent(node: Node): Node | null;
    shadowOf(el: Element): ShadowRoot | null;
    siteRule(): SiteRule;
  };
  boxes: {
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
    show(options: { anchor: () => DOMRect; state: string; text: string; actions?: Array<[string, () => void]>; gone?: () => void }): void;
    hide(): void;
  };
};
