/* @ds-bundle: {"format":4,"namespace":"SHUSHU","components":[{"name":"Button"},{"name":"TextField"},{"name":"Select"},{"name":"Checkbox"},{"name":"Switch"},{"name":"Tag"},{"name":"Card"},{"name":"ProjectCard"},{"name":"Alert"},{"name":"Tabs"},{"name":"Table"},{"name":"EmptyState"}]} */
(function () {
  var React = window.React;
  var h = React.createElement;
  var cx = function () { return Array.prototype.filter.call(arguments, Boolean).join(' '); };
  var uid = 0;
  function useId(given) { var r = React.useRef(given || 'ss-' + (++uid)); return r.current; }

  // Lucide icon paths (ISC license), stroke 1.5
  var ICONS = {
    check: [['path', { d: 'M20 6 9 17l-5-5' }]],
    plus: [['path', { d: 'M5 12h14' }], ['path', { d: 'M12 5v14' }]],
    chevronDown: [['path', { d: 'm6 9 6 6 6-6' }]],
    info: [['circle', { cx: 12, cy: 12, r: 10 }], ['path', { d: 'M12 16v-4' }], ['path', { d: 'M12 8h.01' }]],
    circleCheck: [['circle', { cx: 12, cy: 12, r: 10 }], ['path', { d: 'm9 12 2 2 4-4' }]],
    triangleAlert: [['path', { d: 'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3' }], ['path', { d: 'M12 9v4' }], ['path', { d: 'M12 17h.01' }]],
    circleAlert: [['circle', { cx: 12, cy: 12, r: 10 }], ['path', { d: 'M12 8v4' }], ['path', { d: 'M12 16h.01' }]],
    inbox: [['path', { d: 'M22 12h-6l-2 3h-4l-2-3H2' }], ['path', { d: 'M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z' }]],
    trash: [['path', { d: 'M3 6h18' }], ['path', { d: 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6' }], ['path', { d: 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' }]],
    download: [['path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }], ['path', { d: 'm7 10 5 5 5-5' }], ['path', { d: 'M12 15V3' }]]
  };
  function Icon(props) {
    var parts = ICONS[props.name] || [];
    return h('svg', { className: cx('ss-icon', props.size === 'lg' && 'lg'), viewBox: '0 0 24 24', 'aria-hidden': 'true' },
      parts.map(function (p, i) { return h(p[0], Object.assign({ key: i }, p[1])); }));
  }

  function Button(props) {
    var variant = props.variant || 'secondary', size = props.size || 'md';
    var rest = Object.assign({}, props); delete rest.variant; delete rest.size; delete rest.icon; delete rest.className;
    return h('button', Object.assign({ type: 'button' }, rest, {
      className: cx('ss-btn', 'ss-btn-' + variant, size !== 'md' && 'ss-btn-' + size, props.className)
    }), props.icon ? h(Icon, { name: props.icon }) : null, props.children);
  }

  function FieldShell(id, props, control) {
    return h('div', { className: 'ss-field' },
      props.label ? h('label', { className: 'ss-label', htmlFor: id }, props.label) : null,
      control,
      props.error ? h('p', { className: 'ss-error', id: id + '-msg' }, h(Icon, { name: 'circleAlert' }), props.error)
        : props.hint ? h('p', { className: 'ss-hint', id: id + '-msg' }, props.hint) : null);
  }

  function TextField(props) {
    var id = useId(props.id);
    var rest = Object.assign({}, props); ['label', 'hint', 'error', 'multiline', 'id'].forEach(function (k) { delete rest[k]; });
    var control = h(props.multiline ? 'textarea' : 'input', Object.assign({}, rest, {
      id: id, className: 'ss-input', 'aria-invalid': props.error ? 'true' : undefined,
      'aria-describedby': (props.error || props.hint) ? id + '-msg' : undefined
    }));
    return FieldShell(id, props, control);
  }

  function Select(props) {
    var id = useId(props.id);
    var options = props.options || [];
    var st = React.useState(props.defaultValue);
    var value = props.value !== undefined ? props.value : st[0];
    var openSt = React.useState(!!props.defaultOpen), open = openSt[0], setOpen = openSt[1];
    var selIdx = options.findIndex(function (o) { return o.value === value; });
    var actSt = React.useState(selIdx >= 0 ? selIdx : 0), active = actSt[0], setActive = actSt[1];
    var rootRef = React.useRef(null);
    React.useEffect(function () {
      if (!open) return;
      function onDown(e) { if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false); }
      document.addEventListener('mousedown', onDown);
      return function () { document.removeEventListener('mousedown', onDown); };
    }, [open]);
    function choose(i) {
      var o = options[i]; if (!o || o.disabled) return;
      st[1](o.value); if (props.onChange) props.onChange(o.value); setOpen(false);
    }
    function step(dir) {
      var n = options.length, i = active;
      for (var k = 0; k < n; k++) { i = (i + dir + n) % n; if (!options[i].disabled) break; }
      setActive(i);
    }
    function onKey(e) {
      if (props.disabled) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!open) { setOpen(true); return; } step(e.key === 'ArrowDown' ? 1 : -1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (open) choose(active); else setOpen(true); }
      else if (e.key === 'Escape') { setOpen(false); }
      else if (e.key === 'Tab') { setOpen(false); }
    }
    var current = options[selIdx];
    var trigger = h('button', {
      type: 'button', id: id, className: cx('ss-select-trigger', open && 'is-open'), disabled: props.disabled,
      'aria-haspopup': 'listbox', 'aria-expanded': open ? 'true' : 'false', 'aria-controls': id + '-list',
      'aria-invalid': props.error ? 'true' : undefined, 'aria-describedby': (props.error || props.hint) ? id + '-msg' : undefined,
      'aria-activedescendant': open ? id + '-opt-' + active : undefined,
      onClick: function () { setOpen(!open); }, onKeyDown: onKey
    },
      h('span', { className: cx('ss-select-value', !current && 'is-placeholder') }, current ? current.label : (props.placeholder || '請選擇…')),
      h(Icon, { name: 'chevronDown' }));
    var menu = open ? h('ul', { className: 'ss-menu', role: 'listbox', id: id + '-list', 'aria-labelledby': id },
      options.map(function (o, i) {
        return h('li', {
          key: o.value, id: id + '-opt-' + i, role: 'option', 'aria-selected': o.value === value ? 'true' : 'false',
          'aria-disabled': o.disabled ? 'true' : undefined,
          className: cx('ss-option', i === active && 'is-active'),
          onMouseEnter: function () { if (!o.disabled) setActive(i); },
          onMouseDown: function (e) { e.preventDefault(); }, onClick: function () { choose(i); }
        },
          h('span', { className: 'ss-option-check' }, o.value === value ? h(Icon, { name: 'check' }) : null),
          h('span', { className: 'ss-option-text' },
            h('span', { className: 'ss-option-label' }, o.label),
            o.description ? h('span', { className: 'ss-option-desc' }, o.description) : null),
          o.meta ? h('span', { className: 'ss-option-meta' }, o.meta) : null);
      })) : null;
    return FieldShell(id, props, h('div', { className: 'ss-select-root', ref: rootRef }, trigger, menu));
  }

  function Checkbox(props) {
    var rest = Object.assign({}, props); delete rest.label;
    return h('label', { className: 'ss-check' }, h('input', Object.assign({ type: 'checkbox' }, rest)), h('span', null, props.label));
  }

  function Switch(props) {
    var rest = Object.assign({}, props); delete rest.label;
    return h('label', { className: 'ss-switch' }, h('input', Object.assign({ type: 'checkbox', role: 'switch' }, rest)), h('span', null, props.label));
  }

  function Tag(props) {
    var tone = props.tone || 'neutral';
    return h('span', { className: cx('ss-tag', tone !== 'neutral' && 'ss-tag-' + tone) },
      props.dot ? h('span', { className: 'ss-tag-dot', 'aria-hidden': 'true' })
        : h('span', { className: 'ss-tag-hash', 'aria-hidden': 'true' }, '#'),
      props.children);
  }

  function Card(props) {
    return h('section', { className: cx('ss-card', props.padding === 'sm' && 'ss-card-sm', props.className) },
      props.title ? h('h3', { className: 'ss-card-title' }, props.title) : null,
      props.description ? h('p', { className: 'ss-card-desc' }, props.description) : null,
      props.children ? h('div', { className: 'ss-card-body' }, props.children) : null,
      props.footer ? h('div', { className: 'ss-card-footer' }, props.footer) : null);
  }

  function ProjectCard(props) {
    var material = props.material || 'oat';
    var coverStyle = props.cover ? { backgroundImage: 'url("' + props.cover + '")' } : undefined;
    return h(props.href ? 'a' : 'article', { className: 'ss-project', href: props.href },
      h('div', { className: cx('ss-project-cover', !props.cover && 'ss-m-' + material), style: coverStyle },
        props.cover ? null : h('span', { className: 'ss-project-cover-title' }, props.coverTitle || props.title)),
      h('div', { className: 'ss-project-body' },
        h('h3', { className: 'ss-card-title' }, props.title),
        props.description ? h('p', { className: 'ss-card-desc' }, props.description) : null,
        props.tags && props.tags.length ? h('div', { className: 'ss-project-tags' },
          props.tags.map(function (t) { return h(Tag, { key: t }, t); })) : null));
  }

  var ALERT_ICON = { info: 'info', success: 'circleCheck', warning: 'triangleAlert', danger: 'circleAlert' };
  function Alert(props) {
    var tone = props.tone || 'info';
    return h('div', { className: cx('ss-alert', tone !== 'info' && 'ss-alert-' + tone, !props.title && 'ss-alert-plain'), role: tone === 'danger' ? 'alert' : 'status' },
      h('span', { className: 'ss-alert-icon' }, h(Icon, { name: ALERT_ICON[tone] })),
      h('div', { className: 'ss-alert-content' },
        props.title ? h('p', { className: 'ss-alert-title' }, props.title) : null,
        props.children ? h('p', { className: 'ss-alert-text' }, props.children) : null));
  }

  function Tabs(props) {
    var items = props.items || [];
    var st = React.useState(props.defaultValue || (items[0] && items[0].id));
    var value = props.value !== undefined ? props.value : st[0];
    return h('div', { className: 'ss-tabs', role: 'tablist' }, items.map(function (it) {
      return h('button', {
        key: it.id, type: 'button', role: 'tab', className: 'ss-tab', 'aria-selected': it.id === value ? 'true' : 'false',
        onClick: function () { st[1](it.id); if (props.onChange) props.onChange(it.id); }
      }, it.label);
    }));
  }

  function Table(props) {
    var cols = props.columns || [];
    return h('div', { className: 'ss-table-wrap' }, h('table', { className: 'ss-table' },
      h('thead', null, h('tr', null, cols.map(function (c) {
        return h('th', { key: c.key, className: c.align === 'right' ? 'right' : undefined }, c.label);
      }))),
      h('tbody', null, (props.rows || []).map(function (r, i) {
        var key = r.key !== undefined ? r.key : i;
        return h('tr', { key: key, 'aria-selected': props.selectedKey === key ? 'true' : undefined }, cols.map(function (c) {
          return h('td', { key: c.key, className: cx(c.align === 'right' && 'right', c.mono && 'mono') || undefined },
            c.render ? c.render(r) : r[c.key]);
        }));
      }))));
  }

  function EmptyState(props) {
    return h('div', { className: 'ss-empty' },
      h(Icon, { name: props.icon || 'inbox', size: 'lg' }),
      h('p', { className: 'ss-empty-title' }, props.title),
      props.description ? h('p', { className: 'ss-empty-desc' }, props.description) : null,
      props.action || null);
  }

  window.SHUSHU = Object.assign(window.SHUSHU || {}, {
    Button: Button, TextField: TextField, Select: Select, Checkbox: Checkbox, Switch: Switch, Tag: Tag,
    Card: Card, ProjectCard: ProjectCard, Alert: Alert, Tabs: Tabs, Table: Table, EmptyState: EmptyState, Icon: Icon
  });
})();
