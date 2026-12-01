/**
 * 可视化编辑器：向预览 iframe 注入事件脚本，把用户选中的元素信息回传给对话页。
 * 注入依赖 iframe 与主站同源，预览地址需走 Vite/Nginx 的 /api/static 代理。
 */
export interface ElementInfo {
  tagName: string
  id: string
  className: string
  textContent: string
  selector: string
  pagePath: string
  rect: {
    top: number
    left: number
    width: number
    height: number
  }
}

export interface VisualEditorOptions {
  onElementSelected?: (elementInfo: ElementInfo) => void
}

export class VisualEditor {
  private iframe: HTMLIFrameElement | null = null
  private isEditMode = false
  private options: VisualEditorOptions

  constructor(options: VisualEditorOptions = {}) {
    this.options = options
  }

  /** 绑定预览 iframe */
  init(iframe: HTMLIFrameElement) {
    this.iframe = iframe
  }

  /** 开启编辑模式 */
  enableEditMode() {
    if (!this.iframe) return
    this.isEditMode = true
    // 等 iframe 渲染稳定后再注入，避免文档尚未就绪
    setTimeout(() => this.injectEditScript(), 300)
  }

  /** 退出编辑模式，清掉悬浮和选中效果 */
  disableEditMode() {
    this.isEditMode = false
    this.sendMessageToIframe({ type: 'CLEAR_ALL_EFFECTS' })
  }

  /** 切换编辑模式，返回切换后的状态 */
  toggleEditMode() {
    if (this.isEditMode) {
      this.disableEditMode()
    } else {
      this.enableEditMode()
    }
    return this.isEditMode
  }

  /** 清除 iframe 内的选中效果 */
  clearSelection() {
    this.sendMessageToIframe({ type: 'CLEAR_SELECTION' })
  }

  /** iframe 每次加载完成后调用，编辑模式下需要重新注入脚本 */
  onIframeLoad() {
    if (!this.isEditMode) return
    setTimeout(() => this.injectEditScript(), 500)
  }

  /** 处理 iframe 回传的消息 */
  handleIframeMessage(event: MessageEvent) {
    const { type, data } = event.data || {}
    if (type === 'ELEMENT_SELECTED' && data?.elementInfo) {
      this.options.onElementSelected?.(data.elementInfo)
    }
  }

  private sendMessageToIframe(message: Record<string, unknown>) {
    this.iframe?.contentWindow?.postMessage(message, '*')
  }

  private injectEditScript() {
    if (!this.iframe) return

    const tryInject = () => {
      if (!this.iframe) return
      let doc: Document | null = null
      try {
        doc = this.iframe.contentDocument
      } catch (error) {
        // 跨域 iframe 读不到 DOM，注入只能同源（预览需走 /api/static 代理）
        console.warn('预览页与主站不同源，无法注入可视化编辑脚本', error)
        return
      }
      if (!doc || !doc.head || !doc.body) {
        setTimeout(tryInject, 100)
        return
      }
      // 脚本已注入过（例如先退出再进入编辑模式），只需通知它恢复编辑状态
      if (doc.getElementById('visual-edit-script')) {
        this.sendMessageToIframe({ type: 'TOGGLE_EDIT_MODE', editMode: true })
        return
      }
      const script = doc.createElement('script')
      script.id = 'visual-edit-script'
      script.textContent = generateEditScript()
      doc.head.appendChild(script)
    }

    tryInject()
  }
}

/** 在预览页内运行的脚本：悬浮/选中高亮，点击后把元素信息 postMessage 给主站 */
const generateEditScript = () => `
  (function () {
    var isEditMode = true;
    var currentHoverElement = null;
    var currentSelectedElement = null;
    var listenersAdded = false;

    function injectStyles() {
      if (document.getElementById('edit-mode-styles')) return;
      var style = document.createElement('style');
      style.id = 'edit-mode-styles';
      style.textContent =
        '.edit-hover { outline: 2px dashed #222222 !important; outline-offset: 2px !important; cursor: crosshair !important; } ' +
        '.edit-selected { outline: 2px solid #222222 !important; outline-offset: 2px !important; cursor: default !important; }';
      document.head.appendChild(style);
    }

    function readClasses(element) {
      var value = element.className;
      if (typeof value === 'string') {
        return value.split(' ').filter(function (item) {
          return item && item.indexOf('edit-') !== 0;
        });
      }
      // SVG 元素的 className 是 SVGAnimatedString
      if (value && typeof value.baseVal === 'string') {
        return value.baseVal.split(' ').filter(Boolean);
      }
      return [];
    }

    function generateSelector(element) {
      var path = [];
      var current = element;
      while (current && current !== document.body) {
        var selector = current.tagName.toLowerCase();
        if (current.id) {
          selector += '#' + current.id;
          path.unshift(selector);
          break;
        }
        var classes = readClasses(current);
        if (classes.length > 0) {
          selector += '.' + classes.join('.');
        }
        var parent = current.parentElement;
        var siblings = parent ? Array.prototype.slice.call(parent.children) : [];
        selector += ':nth-child(' + (siblings.indexOf(current) + 1) + ')';
        path.unshift(selector);
        current = parent;
      }
      return path.join(' > ');
    }

    function getElementInfo(element) {
      var rect = element.getBoundingClientRect();
      var text = (element.textContent || '').trim();
      return {
        tagName: element.tagName,
        id: element.id || '',
        className: readClasses(element).join(' '),
        textContent: text.substring(0, 100),
        selector: generateSelector(element),
        pagePath: window.location.search + window.location.hash,
        rect: { top: rect.top, left: rect.left, width: rect.width, height: rect.height }
      };
    }

    function clearHoverEffect() {
      if (currentHoverElement) {
        currentHoverElement.classList.remove('edit-hover');
        currentHoverElement = null;
      }
    }

    function clearSelectedEffect() {
      var selected = document.querySelectorAll('.edit-selected');
      for (var i = 0; i < selected.length; i++) {
        selected[i].classList.remove('edit-selected');
      }
      currentSelectedElement = null;
    }

    function isIgnoredTarget(target) {
      return !target || target === document.body || target === document.documentElement ||
        target.tagName === 'SCRIPT' || target.tagName === 'STYLE';
    }

    function addEventListeners() {
      if (listenersAdded || !document.body) return;

      document.body.addEventListener('mouseover', function (event) {
        if (!isEditMode || isIgnoredTarget(event.target)) return;
        if (event.target === currentHoverElement || event.target === currentSelectedElement) return;
        clearHoverEffect();
        event.target.classList.add('edit-hover');
        currentHoverElement = event.target;
      }, true);

      document.body.addEventListener('mouseout', function (event) {
        if (!isEditMode) return;
        if (!event.relatedTarget || !event.target.contains(event.relatedTarget)) {
          clearHoverEffect();
        }
      }, true);

      document.body.addEventListener('click', function (event) {
        if (!isEditMode || isIgnoredTarget(event.target)) return;
        // 编辑模式下点击只用于选中元素，不触发页面自身的跳转和交互
        event.preventDefault();
        event.stopPropagation();
        clearSelectedEffect();
        clearHoverEffect();
        event.target.classList.add('edit-selected');
        currentSelectedElement = event.target;
        window.parent.postMessage({
          type: 'ELEMENT_SELECTED',
          data: { elementInfo: getElementInfo(event.target) }
        }, '*');
      }, true);

      listenersAdded = true;
    }

    function showEditTip() {
      if (document.getElementById('edit-tip')) return;
      var tip = document.createElement('div');
      tip.id = 'edit-tip';
      tip.textContent = '编辑模式已开启：悬浮查看元素，点击选中';
      tip.style.cssText =
        'position: fixed; top: 16px; right: 16px; z-index: 9999;' +
        'background: #222222; color: #ffffff; padding: 10px 14px; border-radius: 5px;' +
        'font-size: 13px; box-shadow: 4px 5px 0 rgba(34, 34, 34, 0.16);';
      document.body.appendChild(tip);
      setTimeout(function () {
        if (tip.parentNode) tip.remove();
      }, 3000);
    }

    window.addEventListener('message', function (event) {
      var data = event.data || {};
      if (data.type === 'TOGGLE_EDIT_MODE') {
        isEditMode = !!data.editMode;
        if (isEditMode) {
          injectStyles();
          addEventListeners();
          showEditTip();
        } else {
          clearHoverEffect();
          clearSelectedEffect();
        }
      } else if (data.type === 'CLEAR_SELECTION') {
        clearSelectedEffect();
      } else if (data.type === 'CLEAR_ALL_EFFECTS') {
        isEditMode = false;
        clearHoverEffect();
        clearSelectedEffect();
        var tip = document.getElementById('edit-tip');
        if (tip) tip.remove();
      }
    });

    injectStyles();
    addEventListeners();
    showEditTip();
  })();
`
