/** @odoo-module **/
/**
 * Enter Tab Function, by IT Horizon Solutions (https://ithorizon.co).
 *
 * In backend form views, Enter moves the cursor to the next editable field,
 * the way Tab does. Odoo keeps Enter where it already means something:
 * multi-line text, the HTML editor, buttons, editable list rows and the
 * dropdown of a relational field (where Enter picks the highlighted record;
 * the cursor moves on right after).
 */
import { registry } from "@web/core/registry";

const SKIPPED_INPUT_TYPES = new Set([
    "hidden", "checkbox", "radio", "file", "button", "submit", "reset", "image", "color", "range",
]);
const EXCLUDED_ZONES = ".o_list_renderer, .o_field_html, .o_kanban_renderer, .note-editable, [contenteditable='true']";
const DROPDOWN_SELECTOR = ".o-autocomplete--dropdown-menu";
const DROPDOWN_SETTLE_MS = 200;

function isVisible(el) {
    return Boolean(el.offsetParent || el.getClientRects().length);
}

function isNavigable(el) {
    if (el.disabled || el.readOnly || !isVisible(el)) {
        return false;
    }
    if (el.tagName === "INPUT" && SKIPPED_INPUT_TYPES.has((el.type || "text").toLowerCase())) {
        return false;
    }
    return !el.closest(EXCLUDED_ZONES);
}

function focusNext(current) {
    const form = current.closest(".o_form_view");
    if (!form || !document.contains(current)) {
        return;
    }
    const fields = [...form.querySelectorAll("input, select")].filter(isNavigable);
    const next = fields[fields.indexOf(current) + 1];
    if (!next) {
        return;
    }
    next.focus();
    if (typeof next.select === "function" && next.tagName === "INPUT") {
        next.select();
    }
}

function onKeydown(ev) {
    if (ev.key !== "Enter" || ev.isComposing || ev.shiftKey || ev.ctrlKey || ev.altKey || ev.metaKey) {
        return;
    }
    const target = ev.target;
    if (!(target instanceof HTMLElement) || !target.matches("input, select")) {
        return;
    }
    if (!target.closest(".o_form_view") || !isNavigable(target)) {
        return;
    }
    if (target.getAttribute("role") === "combobox") {
        // Let the autocomplete handle Enter first (it picks the highlighted
        // record), then move on once its dropdown has closed.
        setTimeout(() => {
            if (document.activeElement === target && !document.querySelector(DROPDOWN_SELECTOR)) {
                focusNext(target);
            }
        }, DROPDOWN_SETTLE_MS);
        return;
    }
    ev.preventDefault();
    ev.stopPropagation();
    focusNext(target);
}

registry.category("services").add("ith_enter_tab_function", {
    start() {
        document.addEventListener("keydown", onKeydown, true);
    },
});
