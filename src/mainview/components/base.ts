import { LitElement } from 'lit';
import store from '../../../resources/js/modules/state.js';

export class BaseComponent extends LitElement {
  protected unsubscribeList: (() => void)[] = [];

  protected createRenderRoot() {
    return this; // Render directly in Light DOM so global CSS applies perfectly
  }

  // Helper to subscribe to state and auto-request update
  subscribeKey(key: string) {
    // Sync initial value from store to local property
    (this as any)[key] = store.get(key);

    const unsub = store.subscribe(key, (newValue: unknown) => {
      (this as any)[key] = newValue;
      this.requestUpdate();
    });
    this.unsubscribeList.push(unsub as () => void);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.unsubscribeList.forEach(unsub => unsub());
    this.unsubscribeList = [];
  }
}
