const rowHeight = 36;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
let nextMenuId = 0, closeOpenPicker;

function feedback(action) {
  const native = window.webkit?.messageHandlers?.chartClubWheelHaptic;
  if (native) native.postMessage(action);
  else if (action === "step") navigator.vibrate?.(8);
}

export function setupWheelPicker(button, { values, formatValue, change, onOpenChange }) {
  const name = button.getAttribute("aria-label"), menuId = "wheel-menu-" + ++nextMenuId;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const value = document.createElement("span"), arrows = document.createElement("span");
  value.textContent = "—";
  arrows.className = "wheel-arrows";
  arrows.setAttribute("aria-hidden", "true");
  button.replaceChildren(value, arrows);
  let current, menu, listeners, gesture, position = 0;

  function preview(next, tick = true) {
    const previous = Math.round(position);
    position = clamp(next, 0, values.length - 1);
    const selected = Math.round(position);
    for (const [i, option] of Array.from(menu.children).entries()) {
      const offset = i - position, distance = Math.abs(offset);
      const angle = clamp(offset * 0.43, -1.52, 1.52);
      const y = reducedMotion.matches ? offset * rowHeight : Math.sin(angle) * 84;
      const scale = reducedMotion.matches ? 1 : 1 - 0.33 * (1 - Math.cos(angle));
      const tilt = reducedMotion.matches ? 0 : -angle * 180 / Math.PI;
      option.style.transform = "translateY(" + y + "px)";
      option.firstElementChild.style.transform = "perspective(280px) rotateX(" + tilt + "deg) scale(" + scale + ")";
      option.style.zIndex = String(6 - Math.round(distance * 2));
      option.style.opacity = String(Math.max(0, 1 - distance * 0.31));
      option.style.visibility = distance > 2.65 ? "hidden" : "visible";
      option.setAttribute("aria-selected", String(i === selected));
    }
    button.setAttribute("aria-activedescendant", menu.children[selected].id);
    if (tick && selected !== previous) feedback("step");
  }

  function close() {
    if (!menu) return;
    listeners.abort();
    const held = gesture;
    gesture = undefined;
    if (held?.target.hasPointerCapture(held.id)) held.target.releasePointerCapture(held.id);
    menu.remove();
    menu = undefined;
    closeOpenPicker = undefined;
    button.setAttribute("aria-expanded", "false");
    button.removeAttribute("aria-controls");
    button.removeAttribute("aria-activedescendant");
    onOpenChange?.(false);
  }
  function commit(index = Math.round(position)) {
    if (!menu || gesture) return;
    const choice = values[index];
    if (index !== Math.round(position)) feedback("step");
    close();
    if (choice !== current) change(choice);
  }
  function open() {
    if (menu || button.disabled) return;
    closeOpenPicker?.();
    closeOpenPicker = close;
    menu = document.createElement("div");
    menu.id = menuId;
    menu.className = "wheel-menu game-font";
    menu.setAttribute("role", "listbox");
    menu.setAttribute("aria-label", name);
    for (const [i, choice] of values.entries()) {
      const option = document.createElement("div");
      option.id = menuId + "-" + i;
      option.dataset.index = String(i);
      option.setAttribute("role", "option");
      const label = document.createElement("span");
      label.textContent = formatValue(choice);
      option.append(label);
      menu.append(option);
    }
    const dialog = button.closest("dialog");
    (dialog || document.body).append(menu);
    const rect = button.getBoundingClientRect(), bounds = dialog?.getBoundingClientRect();
    const left = bounds?.left ?? 0, right = bounds?.right ?? innerWidth;
    const top = bounds?.top ?? 0, bottom = bounds?.bottom ?? innerHeight;
    menu.style.left = clamp(rect.left + (rect.width - menu.offsetWidth) / 2, left + 4, right - menu.offsetWidth - 4) + "px";
    menu.style.top = clamp(rect.top + (rect.height - menu.offsetHeight) / 2, top + 4, bottom - menu.offsetHeight - 4) + "px";
    button.setAttribute("aria-expanded", "true");
    button.setAttribute("aria-controls", menuId);
    preview(values.indexOf(current), false);
    feedback("prepare");
    onOpenChange?.(true);
    listeners = new AbortController();
    const signal = listeners.signal;
    document.addEventListener("pointerdown", e => {
      if (!button.contains(e.target) && !menu.contains(e.target)) close();
    }, { capture: true, signal });
    document.addEventListener("scroll", e => { if (!menu.contains(e.target)) close(); }, { capture: true, signal });
    window.addEventListener("blur", close, { signal });
    window.addEventListener("resize", close, { signal });
    document.addEventListener("visibilitychange", () => { if (document.hidden) close(); }, { signal });
    if (dialog) dialog.addEventListener("close", close, { signal });
    menu.onpointerdown = startDrag;
    menu.onpointermove = moveDrag;
    menu.onpointerup = endDrag;
    menu.onpointercancel = menu.onlostpointercapture = cancelDrag;
    menu.onclick = e => {
      const option = e.target.closest("[role=option]");
      if (!e.detail && option) commit(Number(option.dataset.index));
    };
    menu.addEventListener("wheel", scrollWheel, { passive: false });
  }
  function startDrag(e) {
    if (button.disabled || !e.isPrimary || e.button !== 0 || gesture) return;
    e.preventDefault();
    const wasOpen = !!menu, option = e.target.closest("[role=option]");
    button.focus({ preventScroll: true });
    open();
    const target = e.currentTarget;
    gesture = { id: e.pointerId, target, y: e.clientY, start: position, time: e.timeStamp, moved: false, wasOpen,
      option: option ? Number(option.dataset.index) : undefined };
    target.setPointerCapture(e.pointerId);
  }
  function moveDrag(e) {
    if (gesture?.id !== e.pointerId) return;
    const dy = gesture.y - e.clientY;
    if (!gesture.moved && Math.abs(dy) < 4) return;
    gesture.moved = true;
    const next = gesture.start + dy / rowHeight;
    preview(next);
    if (next !== position) {
      gesture.start = position;
      gesture.y = e.clientY;
    }
  }
  function endDrag(e) {
    if (gesture?.id !== e.pointerId) return;
    moveDrag(e);
    const held = gesture;
    gesture = undefined;
    if (held.moved || held.scrolled) commit();
    else if (held.option !== undefined) commit(held.option);
    else if (held.wasOpen || e.timeStamp - held.time >= 350) commit();
  }
  function cancelDrag(e) {
    if (gesture?.id === e.pointerId) close();
  }
  function scrollWheel(e) {
    if (!menu) return;
    e.preventDefault();
    if (!e.deltaY) return;
    // A pause in wheel events isn't a release. Without a held pointer, confirm by tap or Enter.
    const delta = e.deltaMode === 0 ? e.deltaY / rowHeight : e.deltaY;
    const before = position;
    preview(position + clamp(delta, -1, 1));
    if (gesture) {
      gesture.start += position - before;
      gesture.scrolled = true;
    }
  }
  button.onpointerdown = startDrag;
  button.onpointermove = moveDrag;
  button.onpointerup = endDrag;
  button.onpointercancel = button.onlostpointercapture = cancelDrag;
  button.onclick = e => { if (!e.detail) menu ? commit() : open(); };
  button.addEventListener("wheel", scrollWheel, { passive: false });
  button.onkeydown = e => {
    if (e.key === "Tab") { close(); return; }
    if (!["Enter", " ", "Escape", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
    if (e.key === "Escape" && !menu) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === "Escape") close();
    else if (gesture) return;
    else if (e.key === "Enter" || e.key === " ") menu ? commit() : open();
    else {
      open();
      if (e.key === "Home") preview(0);
      else if (e.key === "End") preview(values.length - 1);
      else preview(Math.round(position) + (e.key === "ArrowUp" ? -1 : 1));
    }
  };
  return {
    setValue(choice) {
      if (current !== choice) close();
      current = choice;
      button.disabled = choice == null;
      value.textContent = button.disabled ? "—" : formatValue(choice);
      button.setAttribute("aria-label", button.disabled ? name : name + ", " + value.textContent);
    },
    close,
  };
}
