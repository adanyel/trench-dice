// Where something sits in the page as it was laid out: turning the screen for the other player doesn't change it.
export function place(node) {
  let left = 0, top = 0;
  const { offsetWidth: width, offsetHeight: height } = node;
  for (let at = node; at && at.id !== 'screen'; at = at.offsetParent) {
    left += at.offsetLeft;
    top += at.offsetTop;
  }
  return { left, top, width, height, right: left + width, bottom: top + height };
}
