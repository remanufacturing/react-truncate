# Frequently Asked Questions

Common questions and usage notes for `@re-dev/react-truncate`.

Source: https://truncate.js.org/guides/faq/

## Does truncation update when only the container width changes?

Yes, starting from `v0.7.0`. In browsers that support [ResizeObserver](https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver), the component automatically observes its container—covering resizable panels and hidden-to-visible transitions—while falling back to `window.resize` elsewhere.

In earlier versions (see [#18](https://github.com/remanufacturing/react-truncate/issues/18)), changing `key` to force a remount was the usual workaround. With `v0.7.0+`, you can remove that workaround and keep the component mounted so `<ShowMore />` preserves its expanded state while resizing.

## What happens if a web font finishes loading late?

Starting from `v0.7.0`, the component recalculates once fonts finish loading, even if the container width stays the same. CSS `text-transform` and fallback measurement when Canvas is unavailable are also handled internally.

## Do Chinese or mixed-language texts still need `separator=""`?

Usually no longer needed since `v0.7.0`. Truncation now follows native CJK wrapping by default and respects CSS `word-break: break-all`. You can still pass a custom `separator` if your content requires specific segmentation rules.

## Which component or option should I pick?

* Use `<ShowMore />` when you need expand/collapse controls.
* Use `<MiddleTruncate />` when the beginning and end of the text matter more than the middle (e.g. file paths or addresses).
* Use `<Truncate />` directly when you want custom ellipsis rendering or your own wrapper.
* Set `truncateAt="word"` (`v0.7.0+`) on `<Truncate />` or `<ShowMore />` when you want complete whitespace-delimited words on the last line; the default character mode keeps as much text as possible.
* Use `<TruncateGroup />` (`v0.7.0+`) for tags, avatars, or buttons where each direct child should stay whole.
