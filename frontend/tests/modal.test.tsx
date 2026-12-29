import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen} from '@testing-library/react';
import {Modal} from '../components/modal';

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {this.setAttribute('open', '');};
  HTMLDialogElement.prototype.close = function () {this.removeAttribute('open');};
});
afterEach(() => cleanup());

describe('Modal', () => {
  it('opens as a native dialog and handles Escape cancellation', () => {
    const close = vi.fn();
    render(<Modal labelledBy="modal-title" onClose={close}><h2 id="modal-title">تأیید</h2><button>تأیید</button></Modal>);
    const dialog = screen.getByRole('dialog', {name: 'تأیید'});
    expect(dialog.hasAttribute('open')).toBe(true);
    fireEvent(dialog, new Event('cancel', {bubbles: false, cancelable: true}));
    expect(close).toHaveBeenCalledOnce();
  });
});
