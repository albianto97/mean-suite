import { Injectable } from '@angular/core';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export type Toast = {
    id: string;
    type: ToastType;
    title?: string;
    message: string;
    durationMs: number;
};

function uid() {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

@Injectable({ providedIn: 'root' })
export class ToastService {
    private _toasts: Toast[] = [];

    get toasts() {
        return this._toasts;
    }

    show(message: string, opts?: Partial<Omit<Toast, 'id' | 'message'>>) {
        const t: Toast = {
            id: uid(),
            message,
            type: opts?.type ?? 'info',
            title: opts?.title,
            durationMs: opts?.durationMs ?? 3200,
        };

        this._toasts = [t, ...this._toasts].slice(0, 5);

        // auto dismiss
        window.setTimeout(() => this.dismiss(t.id), t.durationMs);
        return t.id;
    }

    success(message: string, title?: string) {
        return this.show(message, { type: 'success', title });
    }
    error(message: string, title?: string) {
        return this.show(message, { type: 'error', title, durationMs: 4500 });
    }
    info(message: string, title?: string) {
        return this.show(message, { type: 'info', title });
    }
    warning(message: string, title?: string) {
        return this.show(message, { type: 'warning', title });
    }

    dismiss(id: string) {
        this._toasts = this._toasts.filter(t => t.id !== id);
    }

    clear() {
        this._toasts = [];
    }
}