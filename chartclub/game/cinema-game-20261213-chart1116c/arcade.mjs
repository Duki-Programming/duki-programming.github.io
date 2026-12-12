// The iframe isolates the lounge's mobile layout, wheel pickers and nested
// dialogs from the canvas. Its URL never contains credentials or quiz data.
let dialog, frame, dispatch, userId, sequence = 0;
const pending = new Map();
function open(callback, id) {
  if (dialog) return;
  dispatch = callback;
  userId = id;
  dialog = document.createElement('dialog');
  dialog.id = 'btc-quiz';
  dialog.setAttribute('aria-label', '차트 퀴즈 및 순위');
  frame = document.createElement('iframe');
  frame.title = '차트 퀴즈';
  frame.src = new URL('./quiz/index.html', import.meta.url);
  dialog.append(frame);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    dispatch('close');
  });
  document.body.append(dialog);
  dialog.showModal();
}
function dismiss() {
  if (!dialog) return;
  pending.clear();
  dialog.close();
  dialog.remove();
  dialog = frame = dispatch = userId = null;
  document.getElementById('canvas')?.focus({preventScroll: true});
}
function connect(source) {
  if (!frame || source !== frame.contentWindow) throw new Error('게임에서 차트 퀴즈를 열어 주세요.');
  const owner = frame;
  return {
    user: userId ? {user_id: userId} : null,
    close() { if (frame === owner) dispatch('close'); },
    request(op, data) {
      return new Promise(resolve => {
        if (frame !== owner) return;
        const n = ++sequence;
        pending.set(n, resolve);
        dispatch(op, n, JSON.stringify(data));
      });
    },
  };
}
function reply(n, json) {
  const resolve = pending.get(n);
  pending.delete(n);
  if (resolve) resolve(json);
}
window.BTCQuiz = {open, dismiss, connect, reply};
