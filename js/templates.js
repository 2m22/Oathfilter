// Generated from tools/templates.mjs by tools/compile-templates.mjs (Vue 3.5.46). Do not edit.
// stamp ca117654bba9b5ff

export const moduleView=Vue=>{
const { createElementVNode: _createElementVNode, vModelText: _vModelText, withDirectives: _withDirectives, openBlock: _openBlock, createElementBlock: _createElementBlock, createCommentVNode: _createCommentVNode, renderList: _renderList, Fragment: _Fragment, toDisplayString: _toDisplayString, normalizeStyle: _normalizeStyle, vShow: _vShow, normalizeClass: _normalizeClass, withModifiers: _withModifiers, createTextVNode: _createTextVNode, withKeys: _withKeys, vModelCheckbox: _vModelCheckbox, Teleport: _Teleport, createBlock: _createBlock } = Vue

const _hoisted_1 = ["onMousedown"]
const _hoisted_2 = ["role", "aria-modal", "onKeydown"]
const _hoisted_3 = { class: "mx-scroll" }
const _hoisted_4 = { class: "mx-hero" }
const _hoisted_5 = ["onUpdate:modelValue"]
const _hoisted_6 = ["onClick"]
const _hoisted_7 = ["onClick"]
const _hoisted_8 = ["onClick"]
const _hoisted_9 = ["onClick"]
const _hoisted_10 = ["onClick"]
const _hoisted_11 = ["innerHTML"]
const _hoisted_12 = {
  class: "mx-cats",
  role: "group",
  "aria-label": "Category"
}
const _hoisted_13 = ["aria-pressed", "onClick"]
const _hoisted_14 = ["innerHTML"]
const _hoisted_15 = {
  ref: "comHost",
  class: "mx-com"
}
const _hoisted_16 = {
  key: 0,
  class: "hint"
}
const _hoisted_17 = { class: "mx-h" }
const _hoisted_18 = ["innerHTML"]
const _hoisted_19 = {
  key: 0,
  class: "hint"
}
const _hoisted_20 = { class: "mx-grid" }
const _hoisted_21 = ["data-md", "onClick"]
const _hoisted_22 = {
  class: "lc-scene",
  "aria-hidden": "true"
}
const _hoisted_23 = { class: "lc-body" }
const _hoisted_24 = { class: "lc-name" }
const _hoisted_25 = ["onClick"]
const _hoisted_26 = { class: "lc-desc" }
const _hoisted_27 = { class: "lc-foot" }
const _hoisted_28 = { class: "hint" }
const _hoisted_29 = ["onClick"]
const _hoisted_30 = ["onClick"]
const _hoisted_31 = { class: "mx-bar" }
const _hoisted_32 = {
  class: "mx-meter",
  "aria-hidden": "true"
}
const _hoisted_33 = ["onClick"]
const _hoisted_34 = ["onClick"]
const _hoisted_35 = ["onClick"]
const _hoisted_36 = ["aria-label"]
const _hoisted_37 = {
  class: "lc-scene",
  "aria-hidden": "true"
}
const _hoisted_38 = { class: "mx-in" }
const _hoisted_39 = { class: "mx-line" }
const _hoisted_40 = { class: "lc-name" }
const _hoisted_41 = ["onClick"]
const _hoisted_42 = { class: "lc-desc" }
const _hoisted_43 = {
  key: 0,
  class: "mx-opt"
}
const _hoisted_44 = { class: "lab" }
const _hoisted_45 = {
  key: 0,
  class: "hint"
}
const _hoisted_46 = ["onUpdate:modelValue"]
const _hoisted_47 = ["aria-label"]
const _hoisted_48 = ["aria-pressed", "onClick"]
const _hoisted_49 = ["aria-label"]
const _hoisted_50 = ["aria-pressed", "onClick"]
const _hoisted_51 = { class: "mx-opt" }
const _hoisted_52 = { class: "mx-rules" }
const _hoisted_53 = {
  key: 0,
  class: "hint"
}
const _hoisted_54 = { class: "mx-checks" }
const _hoisted_55 = {
  key: 1,
  class: "hint warn"
}
const _hoisted_56 = {
  key: 2,
  class: "hint warn"
}
const _hoisted_57 = {
  key: 3,
  class: "hint warn"
}
const _hoisted_58 = { class: "mx-row" }
const _hoisted_59 = ["onClick"]
const _hoisted_60 = ["disabled", "onClick"]
const _hoisted_61 = ["onClick"]
const _hoisted_62 = {
  key: 0,
  class: "mx-edit"
}
const _hoisted_63 = ["value"]
const _hoisted_64 = { class: "mx-row" }
const _hoisted_65 = ["onClick"]
const _hoisted_66 = ["onClick"]
const _hoisted_67 = {
  key: 0,
  class: "mx-row"
}
const _hoisted_68 = ["onClick"]
const _hoisted_69 = ["onClick"]
const _hoisted_70 = {
  key: 1,
  class: "mx-row"
}
const _hoisted_71 = { class: "hint" }
const _hoisted_72 = ["onClick"]
const _hoisted_73 = ["onClick"]
const _hoisted_74 = {
  key: 2,
  class: "mx-row mx-own"
}
const _hoisted_75 = ["onClick"]
const _hoisted_76 = ["onClick"]
const _hoisted_77 = ["onClick"]
const _hoisted_78 = ["onClick"]
const _hoisted_79 = ["onClick"]
const _hoisted_80 = ["onMousedown"]
const _hoisted_81 = ["aria-label"]
const _hoisted_82 = { class: "hint" }
const _hoisted_83 = ["onUpdate:modelValue", "onKeydown"]
const _hoisted_84 = {
  class: "ws-pick",
  id: "mdPick"
}
const _hoisted_85 = ["value", "onUpdate:modelValue"]
const _hoisted_86 = ["onUpdate:modelValue"]
const _hoisted_87 = ["onUpdate:modelValue"]
const _hoisted_88 = ["onUpdate:modelValue"]
const _hoisted_89 = { class: "mx-row" }
const _hoisted_90 = ["onClick"]
const _hoisted_91 = ["onClick"]
const _hoisted_92 = ["onClick"]
const _hoisted_93 = ["onUpdate:modelValue"]
const _hoisted_94 = { class: "mx-row" }
const _hoisted_95 = ["onClick"]
const _hoisted_96 = ["onClick"]

return function render(_ctx, _cache) {
  return (_openBlock(), _createBlock(_Teleport, {
    to: "#mdPage",
    disabled: !_ctx.page
  }, [
    (_ctx.page||_ctx.open)
      ? (_openBlock(), _createElementBlock("div", {
          key: 0,
          class: _normalizeClass(_ctx.page?'mx-inline':'mx-back'),
          "data-mdui": "",
          onMousedown: _withModifiers(_ctx.close, ["self"])
        }, [
          _createElementVNode("div", {
            class: "mx",
            role: _ctx.page?null:'dialog',
            "aria-modal": _ctx.page?null:'true',
            "aria-labelledby": "mxT",
            tabindex: "-1",
            ref: "dlg",
            onKeydown: _ctx.onKey
          }, [
            _createElementVNode("div", _hoisted_3, [
              _createElementVNode("header", _hoisted_4, [
                _cache[1] || (_cache[1] = _createElementVNode("div", { class: "mx-intro" }, [
                  _createElementVNode("h2", {
                    id: "mxT",
                    class: "mx-title"
                  }, "Modules"),
                  _createElementVNode("p", null, "Ready-made rule packs. Pick one, adjust it, drop it into your filter.")
                ], -1 /* CACHED */)),
                _withDirectives(_createElementVNode("input", {
                  class: "field mx-q",
                  type: "search",
                  ref: "search",
                  "onUpdate:modelValue": $event => ((_ctx.q) = $event),
                  placeholder: "Search: ring, gems, caster...",
                  "aria-label": "Search"
                }, null, 8 /* PROPS */, _hoisted_5), [
                  [_vModelText, _ctx.q]
                ]),
                _createElementVNode("button", {
                  type: "button",
                  class: "btn gold",
                  id: "mxBuild",
                  onClick: $event => (_ctx.workshop(''))
                }, "Build a module", 8 /* PROPS */, _hoisted_6),
                (_ctx.hasDraft)
                  ? (_openBlock(), _createElementBlock("button", {
                      key: 0,
                      type: "button",
                      class: "btn",
                      onClick: $event => (_ctx.workshop(null))
                    }, "Continue draft", 8 /* PROPS */, _hoisted_7))
                  : _createCommentVNode("v-if", true),
                _createElementVNode("button", {
                  type: "button",
                  class: "btn",
                  id: "mxSaveOpen",
                  onClick: $event => (_ctx.openForm('save'))
                }, "Save rules as module", 8 /* PROPS */, _hoisted_8),
                _createElementVNode("button", {
                  type: "button",
                  class: "btn",
                  id: "mxPasteOpen",
                  onClick: $event => (_ctx.openForm('paste'))
                }, "Paste a module", 8 /* PROPS */, _hoisted_9),
                (!_ctx.page)
                  ? (_openBlock(), _createElementBlock("button", {
                      key: 1,
                      type: "button",
                      class: "btn mx-x",
                      onClick: _ctx.close,
                      "aria-label": "Close organizer (Escape)"
                    }, [
                      _createElementVNode("span", {
                        innerHTML: _ctx.icon('x')
                      }, null, 8 /* PROPS */, _hoisted_11),
                      _cache[0] || (_cache[0] = _createElementVNode("span", null, "Close", -1 /* CACHED */))
                    ], 8 /* PROPS */, _hoisted_10))
                  : _createCommentVNode("v-if", true)
              ]),
              _createElementVNode("div", _hoisted_12, [
                (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.chips, (c) => {
                  return (_openBlock(), _createElementBlock("button", {
                    key: c.name,
                    type: "button",
                    class: "mx-cat",
                    style: _normalizeStyle({'--k':c.rgb}),
                    "aria-pressed": _ctx.group===c.name,
                    onClick: $event => (_ctx.group=c.name)
                  }, [
                    _createElementVNode("span", {
                      innerHTML: c.svg
                    }, null, 8 /* PROPS */, _hoisted_14),
                    _createElementVNode("span", null, _toDisplayString(c.name), 1 /* TEXT */),
                    _createElementVNode("b", null, _toDisplayString(c.n), 1 /* TEXT */)
                  ], 12 /* STYLE, PROPS */, _hoisted_13))
                }), 128 /* KEYED_FRAGMENT */))
              ]),
              _withDirectives(_createElementVNode("div", _hoisted_15, null, 512 /* NEED_PATCH */), [
                [_vShow, _ctx.group===_ctx.comName]
              ]),
              (!_ctx.sections.length&&_ctx.group!==_ctx.comName)
                ? (_openBlock(), _createElementBlock("p", _hoisted_16, "No module matches your search or filters."))
                : _createCommentVNode("v-if", true),
              (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.sections, (s) => {
                return (_openBlock(), _createElementBlock("section", {
                  key: s.name,
                  class: "mx-sec",
                  style: _normalizeStyle({'--k':s.rgb})
                }, [
                  _createElementVNode("h3", _hoisted_17, [
                    _createElementVNode("span", {
                      innerHTML: s.svg
                    }, null, 8 /* PROPS */, _hoisted_18),
                    _createElementVNode("span", null, _toDisplayString(s.name), 1 /* TEXT */)
                  ]),
                  (s.name===_ctx.mineName&&!s.items.length)
                    ? (_openBlock(), _createElementBlock("p", _hoisted_19, "No own modules yet. Save rules of your filter or paste one."))
                    : _createCommentVNode("v-if", true),
                  _createElementVNode("div", _hoisted_20, [
                    (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(s.items, (X) => {
                      return (_openBlock(), _createElementBlock("article", {
                        key: X.key,
                        class: _normalizeClass(["lc", {in:X.added}]),
                        "data-md": X.key,
                        onClick: $event => (_ctx.show(X.key,$event))
                      }, [
                        _createElementVNode("div", _hoisted_22, [
                          (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(X.labels, (l, i) => {
                            return (_openBlock(), _createElementBlock("span", {
                              key: X.sig+i,
                              class: _normalizeClass(["lc-label", 'lc-'+l.kind]),
                              style: _normalizeStyle({'--c':l.c,animationDelay:i*90+'ms'})
                            }, _toDisplayString(l.text), 7 /* TEXT, CLASS, STYLE */))
                          }), 128 /* KEYED_FRAGMENT */))
                        ]),
                        _createElementVNode("div", _hoisted_23, [
                          _createElementVNode("h4", _hoisted_24, [
                            _createElementVNode("button", {
                              type: "button",
                              class: "lc-open",
                              onClick: $event => (_ctx.show(X.key))
                            }, _toDisplayString(X.name), 9 /* TEXT, PROPS */, _hoisted_25)
                          ]),
                          _createElementVNode("p", _hoisted_26, _toDisplayString(X.desc), 1 /* TEXT */),
                          _createElementVNode("div", _hoisted_27, [
                            _createElementVNode("span", _hoisted_28, _toDisplayString(X.note), 1 /* TEXT */),
                            (X.added)
                              ? (_openBlock(), _createElementBlock("button", {
                                  key: 0,
                                  type: "button",
                                  class: "btn lc-done",
                                  onClick: _withModifiers(_ctx.toEditor, ["stop"])
                                }, "✓ In your filter", 8 /* PROPS */, _hoisted_29))
                              : (_openBlock(), _createElementBlock("button", {
                                  key: 1,
                                  type: "button",
                                  class: "btn gold lc-add",
                                  onClick: _withModifiers($event => (_ctx.show(X.key)), ["stop"])
                                }, "Customize", 8 /* PROPS */, _hoisted_30))
                          ])
                        ])
                      ], 10 /* CLASS, PROPS */, _hoisted_21))
                    }), 128 /* KEYED_FRAGMENT */))
                  ])
                ], 4 /* STYLE */))
              }), 128 /* KEYED_FRAGMENT */))
            ]),
            _createElementVNode("footer", _hoisted_31, [
              _cache[2] || (_cache[2] = _createElementVNode("b", null, "Your filter", -1 /* CACHED */)),
              _createElementVNode("span", _hoisted_32, [
                _createElementVNode("i", {
                  style: _normalizeStyle({width:Math.min(100,_ctx.n/_ctx.max*100)+'%'})
                }, null, 4 /* STYLE */)
              ]),
              _createElementVNode("span", {
                class: _normalizeClass(["mx-count", {bad:_ctx.n>_ctx.max}])
              }, _toDisplayString(_ctx.n) + " / " + _toDisplayString(_ctx.max) + " rules", 3 /* TEXT, CLASS */),
              _createElementVNode("span", {
                class: _normalizeClass(["mx-msg", {bad:_ctx.bad}]),
                role: "status",
                "aria-live": "polite"
              }, _toDisplayString(_ctx.msg), 3 /* TEXT, CLASS */),
              (_ctx.canUndo)
                ? (_openBlock(), _createElementBlock("button", {
                    key: 0,
                    type: "button",
                    class: "btn mx-undo",
                    onClick: _ctx.undo
                  }, "Undo", 8 /* PROPS */, _hoisted_33))
                : _createCommentVNode("v-if", true),
              _createElementVNode("button", {
                type: "button",
                class: "btn gold",
                onClick: _ctx.toEditor
              }, _toDisplayString(_ctx.page ? 'Open Rule Editor' : 'Show my rules'), 9 /* TEXT, PROPS */, _hoisted_34)
            ]),
            (_ctx.D)
              ? (_openBlock(), _createElementBlock(_Fragment, { key: 0 }, [
                  _createElementVNode("div", {
                    class: "mx-shade",
                    onClick: _ctx.shut
                  }, null, 8 /* PROPS */, _hoisted_35),
                  _createElementVNode("aside", {
                    class: "mx-drawer",
                    ref: "drawer",
                    tabindex: "-1",
                    style: _normalizeStyle({'--k':_ctx.D.rgb}),
                    "aria-label": _ctx.D.name
                  }, [
                    (_openBlock(true), _createElementBlock(_Fragment, null, _renderList([_ctx.D], (X) => {
                      return (_openBlock(), _createElementBlock("div", {
                        key: X.key
                      }, [
                        _createElementVNode("div", _hoisted_37, [
                          (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(X.labels, (l, i) => {
                            return (_openBlock(), _createElementBlock("span", {
                              key: X.sig+i,
                              class: _normalizeClass(["lc-label", 'lc-'+l.kind]),
                              style: _normalizeStyle({'--c':l.c,animationDelay:i*90+'ms'})
                            }, _toDisplayString(l.text), 7 /* TEXT, CLASS, STYLE */))
                          }), 128 /* KEYED_FRAGMENT */))
                        ]),
                        _createElementVNode("div", _hoisted_38, [
                          _createElementVNode("div", _hoisted_39, [
                            _createElementVNode("h3", _hoisted_40, _toDisplayString(_ctx.D.name), 1 /* TEXT */),
                            _createElementVNode("button", {
                              type: "button",
                              class: "btn mx-shut",
                              onClick: _ctx.shut
                            }, "Close", 8 /* PROPS */, _hoisted_41)
                          ]),
                          _createElementVNode("p", _hoisted_42, _toDisplayString(_ctx.D.desc), 1 /* TEXT */),
                          (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.D.opts, (o, i) => {
                            return (_openBlock(), _createElementBlock(_Fragment, {
                              key: o[0]
                            }, [
                              (_ctx.D.shown[i])
                                ? (_openBlock(), _createElementBlock("div", _hoisted_43, [
                                    _createElementVNode("span", _hoisted_44, [
                                      _createTextVNode(_toDisplayString(o[0]) + " ", 1 /* TEXT */),
                                      (o[2])
                                        ? (_openBlock(), _createElementBlock("small", _hoisted_45, "pick one or more"))
                                        : _createCommentVNode("v-if", true)
                                    ]),
                                    (o[2]==='affix')
                                      ? (_openBlock(), _createElementBlock(_Fragment, { key: 0 }, [
                                          _withDirectives(_createElementVNode("input", {
                                            class: "field mx-aq",
                                            type: "search",
                                            "onUpdate:modelValue": $event => ((_ctx.aq) = $event),
                                            placeholder: "Search all affixes...",
                                            "aria-label": "Search all affixes..."
                                          }, null, 8 /* PROPS */, _hoisted_46), [
                                            [_vModelText, _ctx.aq]
                                          ]),
                                          _createElementVNode("div", {
                                            class: "seg",
                                            role: "group",
                                            "aria-label": o[0]
                                          }, [
                                            (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.D.affix[i].list, (t) => {
                                              return (_openBlock(), _createElementBlock("button", {
                                                key: t,
                                                type: "button",
                                                "aria-pressed": _ctx.D.affix[i].got.includes(t),
                                                onClick: $event => (_ctx.pickAffix(i,t))
                                              }, _toDisplayString(t), 9 /* TEXT, PROPS */, _hoisted_48))
                                            }), 128 /* KEYED_FRAGMENT */))
                                          ], 8 /* PROPS */, _hoisted_47)
                                        ], 64 /* STABLE_FRAGMENT */))
                                      : (_openBlock(), _createElementBlock("div", {
                                          key: 1,
                                          class: "seg",
                                          role: "group",
                                          "aria-label": o[0]
                                        }, [
                                          (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(o[1], (v, j) => {
                                            return (_openBlock(), _createElementBlock("button", {
                                              key: v,
                                              type: "button",
                                              "aria-pressed": [_ctx.D.o[i]].flat().includes(j),
                                              onClick: $event => (_ctx.choose(i,j))
                                            }, _toDisplayString(v), 9 /* TEXT, PROPS */, _hoisted_50))
                                          }), 128 /* KEYED_FRAGMENT */))
                                        ], 8 /* PROPS */, _hoisted_49))
                                  ]))
                                : _createCommentVNode("v-if", true)
                            ], 64 /* STABLE_FRAGMENT */))
                          }), 128 /* KEYED_FRAGMENT */)),
                          _createElementVNode("div", _hoisted_51, [
                            _cache[3] || (_cache[3] = _createElementVNode("span", { class: "lab" }, "What it does", -1 /* CACHED */)),
                            _createElementVNode("ul", _hoisted_52, [
                              (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.D.rules, (r, i) => {
                                return (_openBlock(), _createElementBlock("li", { key: i }, [
                                  _createElementVNode("span", null, [
                                    _createTextVNode(_toDisplayString(r.name), 1 /* TEXT */),
                                    (r.aff)
                                      ? (_openBlock(), _createElementBlock("small", _hoisted_53, " · " + _toDisplayString(r.aff), 1 /* TEXT */))
                                      : _createCommentVNode("v-if", true)
                                  ]),
                                  _createElementVNode("b", {
                                    class: _normalizeClass(["mx-act", 'lc-'+r.kind])
                                  }, _toDisplayString(r.act), 3 /* TEXT, CLASS */)
                                ]))
                              }), 128 /* KEYED_FRAGMENT */))
                            ])
                          ]),
                          _createElementVNode("ul", _hoisted_54, [
                            (!_ctx.D.added)
                              ? (_openBlock(), _createElementBlock(_Fragment, { key: 0 }, [
                                  (_ctx.D.ck.over)
                                    ? (_openBlock(), _createElementBlock("li", {
                                        key: 0,
                                        class: _normalizeClass(["hint", 'bad'])
                                      }, "The filter would have " + _toDisplayString(_ctx.D.ck.total) + " rules. The limit is " + _toDisplayString(_ctx.max) + ". Delete " + _toDisplayString(_ctx.D.ck.total-_ctx.max) + " rules first.", 1 /* TEXT */))
                                    : _createCommentVNode("v-if", true),
                                  (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.D.notes, (t) => {
                                    return (_openBlock(), _createElementBlock("li", {
                                      key: t,
                                      class: "hint"
                                    }, _toDisplayString(t), 1 /* TEXT */))
                                  }), 128 /* KEYED_FRAGMENT */)),
                                  (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.D.ck.issues, (s) => {
                                    return (_openBlock(), _createElementBlock("li", {
                                      key: s.rule+s.code,
                                      class: "hint bad"
                                    }, _toDisplayString(s.text), 1 /* TEXT */))
                                  }), 128 /* KEYED_FRAGMENT */)),
                                  (_ctx.D.ck.shadowed.length)
                                    ? (_openBlock(), _createElementBlock("li", _hoisted_55, "Part of this module would never be reached: rules above already catch it."))
                                    : _createCommentVNode("v-if", true),
                                  (_ctx.D.ck.shadows.length)
                                    ? (_openBlock(), _createElementBlock("li", _hoisted_56, "Some of your rules would never be reached after adding this."))
                                    : _createCommentVNode("v-if", true),
                                  (_ctx.D.ck.sell.length)
                                    ? (_openBlock(), _createElementBlock("li", _hoisted_57, "Contains Sell rules. You will be asked to confirm."))
                                    : _createCommentVNode("v-if", true)
                                ], 64 /* STABLE_FRAGMENT */))
                              : _createCommentVNode("v-if", true)
                          ]),
                          _createElementVNode("div", _hoisted_58, [
                            (_ctx.D.added)
                              ? (_openBlock(), _createElementBlock("button", {
                                  key: 0,
                                  type: "button",
                                  class: "btn lc-done",
                                  onClick: _ctx.toEditor
                                }, "✓ In your filter", 8 /* PROPS */, _hoisted_59))
                              : (_openBlock(), _createElementBlock("button", {
                                  key: 1,
                                  type: "button",
                                  class: "btn gold mx-add",
                                  disabled: _ctx.D.ck.over||!!_ctx.D.ck.issues.length||!_ctx.D.rules.length,
                                  onClick: $event => (_ctx.add(_ctx.D.key))
                                }, "+ Add to filter", 8 /* PROPS */, _hoisted_60)),
                            _createElementVNode("button", {
                              type: "button",
                              class: "btn",
                              onClick: _ctx.share
                            }, "Share", 8 /* PROPS */, _hoisted_61)
                          ]),
                          (_ctx.shareUrl)
                            ? (_openBlock(), _createElementBlock("div", _hoisted_62, [
                                _createElementVNode("input", {
                                  class: "field",
                                  type: "text",
                                  readonly: "",
                                  value: _ctx.shareUrl,
                                  "aria-label": "Share link",
                                  "data-mdurl": "1"
                                }, null, 8 /* PROPS */, _hoisted_63),
                                _createElementVNode("div", _hoisted_64, [
                                  _createElementVNode("button", {
                                    type: "button",
                                    class: "btn",
                                    onClick: $event => (_ctx.copy(_ctx.shareUrl,'Link copied.'))
                                  }, "Copy link", 8 /* PROPS */, _hoisted_65),
                                  _createElementVNode("button", {
                                    type: "button",
                                    class: "btn",
                                    onClick: $event => (_ctx.copy('[Oathfilter module]('+_ctx.shareUrl+')','Discord link copied.'))
                                  }, "Copy for Discord", 8 /* PROPS */, _hoisted_66)
                                ])
                              ]))
                            : _createCommentVNode("v-if", true),
                          (_ctx.D.own)
                            ? (_openBlock(), _createElementBlock(_Fragment, { key: 1 }, [
                                (_ctx.mode==='del')
                                  ? (_openBlock(), _createElementBlock("div", _hoisted_67, [
                                      _cache[4] || (_cache[4] = _createElementVNode("span", { class: "hint" }, "Delete this module?", -1 /* CACHED */)),
                                      _createElementVNode("button", {
                                        type: "button",
                                        class: "btn danger",
                                        onClick: _ctx.del
                                      }, "Delete", 8 /* PROPS */, _hoisted_68),
                                      _createElementVNode("button", {
                                        type: "button",
                                        class: "btn",
                                        onClick: $event => (_ctx.mode='')
                                      }, "Cancel", 8 /* PROPS */, _hoisted_69)
                                    ]))
                                  : (_ctx.mode==='rep')
                                    ? (_openBlock(), _createElementBlock("div", _hoisted_70, [
                                        _createElementVNode("span", _hoisted_71, "Replace all " + _toDisplayString(_ctx.n) + " rules of your filter?", 1 /* TEXT */),
                                        _createElementVNode("button", {
                                          type: "button",
                                          class: "btn danger",
                                          onClick: _ctx.replace
                                        }, "Replace filter", 8 /* PROPS */, _hoisted_72),
                                        _createElementVNode("button", {
                                          type: "button",
                                          class: "btn",
                                          onClick: $event => (_ctx.mode='')
                                        }, "Cancel", 8 /* PROPS */, _hoisted_73)
                                      ]))
                                    : (_openBlock(), _createElementBlock("div", _hoisted_74, [
                                        _createElementVNode("button", {
                                          type: "button",
                                          class: "btn",
                                          onClick: $event => (_ctx.workshop(_ctx.D.own.id))
                                        }, "Edit", 8 /* PROPS */, _hoisted_75),
                                        _createElementVNode("button", {
                                          type: "button",
                                          class: "btn",
                                          onClick: _ctx.askReplace
                                        }, "Replace filter", 8 /* PROPS */, _hoisted_76),
                                        _createElementVNode("button", {
                                          type: "button",
                                          class: "btn",
                                          onClick: _ctx.dup
                                        }, "Duplicate", 8 /* PROPS */, _hoisted_77),
                                        _createElementVNode("button", {
                                          type: "button",
                                          class: "btn",
                                          onClick: $event => (_ctx.copy(_ctx.fileOf(),'Module copied. Paste it with Paste a module.'))
                                        }, "Copy", 8 /* PROPS */, _hoisted_78),
                                        _createElementVNode("button", {
                                          type: "button",
                                          class: "btn danger",
                                          onClick: $event => (_ctx.mode='del')
                                        }, "Delete", 8 /* PROPS */, _hoisted_79)
                                      ]))
                              ], 64 /* STABLE_FRAGMENT */))
                            : _createCommentVNode("v-if", true),
                          _createElementVNode("p", {
                            class: _normalizeClass(["hint", {bad:_ctx.bad}]),
                            role: "status"
                          }, _toDisplayString(_ctx.msg), 3 /* TEXT, CLASS */)
                        ])
                      ]))
                    }), 128 /* KEYED_FRAGMENT */))
                  ], 12 /* STYLE, PROPS */, _hoisted_36)
                ], 64 /* STABLE_FRAGMENT */))
              : _createCommentVNode("v-if", true),
            (_ctx.dlgKind)
              ? (_openBlock(), _createElementBlock("div", {
                  key: 1,
                  class: "mx-modal",
                  onMousedown: _withModifiers($event => (_ctx.dlgKind=''), ["self"])
                }, [
                  _createElementVNode("div", {
                    class: "mx-box",
                    role: "dialog",
                    "aria-label": _ctx.dlgKind==='save'?'Save rules as module':'Paste a module'
                  }, [
                    (_ctx.dlgKind==='save')
                      ? (_openBlock(), _createElementBlock(_Fragment, { key: 0 }, [
                          _cache[6] || (_cache[6] = _createElementVNode("h3", { class: "lc-name" }, "Save rules as module", -1 /* CACHED */)),
                          _createElementVNode("p", _hoisted_82, "Save rules of your filter (" + _toDisplayString(_ctx.n) + " now) as a module.", 1 /* TEXT */),
                          _cache[7] || (_cache[7] = _createElementVNode("label", {
                            class: "lab",
                            for: "mdName"
                          }, "Name", -1 /* CACHED */)),
                          _withDirectives(_createElementVNode("input", {
                            id: "mdName",
                            class: "field",
                            type: "text",
                            maxlength: "40",
                            "onUpdate:modelValue": $event => ((_ctx.form.name) = $event),
                            placeholder: "e.g. Hide junk",
                            autocomplete: "off",
                            onKeydown: _withKeys(_withModifiers($event => (_ctx.save(false)), ["prevent"]), ["enter"])
                          }, null, 40 /* PROPS, NEED_HYDRATION */, _hoisted_83), [
                            [_vModelText, _ctx.form.name]
                          ]),
                          _cache[8] || (_cache[8] = _createElementVNode("span", { class: "lab" }, "Rules in this module", -1 /* CACHED */)),
                          _createElementVNode("div", _hoisted_84, [
                            (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.picklist, (x) => {
                              return (_openBlock(), _createElementBlock("label", {
                                key: x.id
                              }, [
                                _withDirectives(_createElementVNode("input", {
                                  type: "checkbox",
                                  value: x.id,
                                  "onUpdate:modelValue": $event => ((_ctx.form.sel) = $event)
                                }, null, 8 /* PROPS */, _hoisted_85), [
                                  [_vModelCheckbox, _ctx.form.sel]
                                ]),
                                _cache[5] || (_cache[5] = _createTextVNode()),
                                _createElementVNode("span", null, _toDisplayString(x.text), 1 /* TEXT */)
                              ]))
                            }), 128 /* KEYED_FRAGMENT */))
                          ]),
                          _cache[9] || (_cache[9] = _createElementVNode("label", {
                            class: "lab",
                            for: "mdDesc"
                          }, "Description (optional)", -1 /* CACHED */)),
                          _withDirectives(_createElementVNode("input", {
                            id: "mdDesc",
                            class: "field",
                            type: "text",
                            maxlength: "200",
                            "onUpdate:modelValue": $event => ((_ctx.form.desc) = $event),
                            autocomplete: "off"
                          }, null, 8 /* PROPS */, _hoisted_86), [
                            [_vModelText, _ctx.form.desc]
                          ]),
                          _cache[10] || (_cache[10] = _createElementVNode("label", {
                            class: "lab",
                            for: "mdCatIn"
                          }, "Category (optional)", -1 /* CACHED */)),
                          _withDirectives(_createElementVNode("input", {
                            id: "mdCatIn",
                            class: "field",
                            type: "text",
                            maxlength: "30",
                            "onUpdate:modelValue": $event => ((_ctx.form.cat) = $event),
                            autocomplete: "off"
                          }, null, 8 /* PROPS */, _hoisted_87), [
                            [_vModelText, _ctx.form.cat]
                          ]),
                          _cache[11] || (_cache[11] = _createElementVNode("label", {
                            class: "lab",
                            for: "mdTagIn"
                          }, "Tags (optional)", -1 /* CACHED */)),
                          _withDirectives(_createElementVNode("input", {
                            id: "mdTagIn",
                            class: "field",
                            type: "text",
                            "onUpdate:modelValue": $event => ((_ctx.form.tags) = $event),
                            placeholder: "a, b, c",
                            autocomplete: "off"
                          }, null, 8 /* PROPS */, _hoisted_88), [
                            [_vModelText, _ctx.form.tags]
                          ]),
                          _createElementVNode("div", _hoisted_89, [
                            _createElementVNode("button", {
                              type: "button",
                              class: "btn gold",
                              id: "mdSave",
                              onClick: $event => (_ctx.save(false))
                            }, "Save selected", 8 /* PROPS */, _hoisted_90),
                            _createElementVNode("button", {
                              type: "button",
                              class: "btn",
                              id: "mdAll",
                              onClick: $event => (_ctx.save(true))
                            }, "Save all rules", 8 /* PROPS */, _hoisted_91),
                            _createElementVNode("button", {
                              type: "button",
                              class: "btn",
                              onClick: $event => (_ctx.dlgKind='')
                            }, "Cancel", 8 /* PROPS */, _hoisted_92)
                          ])
                        ], 64 /* STABLE_FRAGMENT */))
                      : (_openBlock(), _createElementBlock(_Fragment, { key: 1 }, [
                          _cache[12] || (_cache[12] = _createElementVNode("h3", { class: "lc-name" }, "Paste a module", -1 /* CACHED */)),
                          _withDirectives(_createElementVNode("textarea", {
                            id: "mdImp",
                            class: "field",
                            rows: "4",
                            "onUpdate:modelValue": $event => ((_ctx.imp) = $event),
                            placeholder: "Paste a copied module here",
                            "aria-label": "Paste a copied module here"
                          }, null, 8 /* PROPS */, _hoisted_93), [
                            [_vModelText, _ctx.imp]
                          ]),
                          _createElementVNode("div", _hoisted_94, [
                            _createElementVNode("button", {
                              type: "button",
                              class: "btn gold",
                              id: "mdImpGo",
                              onClick: _ctx.doImport
                            }, "Add Module", 8 /* PROPS */, _hoisted_95),
                            _createElementVNode("button", {
                              type: "button",
                              class: "btn",
                              onClick: $event => (_ctx.dlgKind='')
                            }, "Cancel", 8 /* PROPS */, _hoisted_96)
                          ])
                        ], 64 /* STABLE_FRAGMENT */)),
                    _createElementVNode("p", {
                      class: _normalizeClass(["hint", {bad:_ctx.bad}]),
                      role: "status"
                    }, _toDisplayString(_ctx.msg), 3 /* TEXT, CLASS */)
                  ], 8 /* PROPS */, _hoisted_81)
                ], 40 /* PROPS, NEED_HYDRATION */, _hoisted_80))
              : _createCommentVNode("v-if", true)
          ], 40 /* PROPS, NEED_HYDRATION */, _hoisted_2)
        ], 42 /* CLASS, PROPS, NEED_HYDRATION */, _hoisted_1))
      : _createCommentVNode("v-if", true)
  ], 8 /* PROPS */, ["disabled"]))
}
};

export const cautionView=Vue=>{
const { createElementVNode: _createElementVNode, toDisplayString: _toDisplayString, renderList: _renderList, Fragment: _Fragment, openBlock: _openBlock, createElementBlock: _createElementBlock, createTextVNode: _createTextVNode, vModelCheckbox: _vModelCheckbox, withDirectives: _withDirectives, withModifiers: _withModifiers, createCommentVNode: _createCommentVNode } = Vue

const _hoisted_1 = ["onKeydown"]
const _hoisted_2 = {
  class: "sub grid gap-3 max-w-md w-full",
  role: "alertdialog",
  "aria-modal": "true",
  "aria-labelledby": "cautT",
  "aria-describedby": "cautD",
  ref: "box",
  tabindex: "-1",
  style: {"background":"var(--bg-panel,#161b22)","display":"grid","gap":"12px","max-width":"28rem","width":"100%"}
}
const _hoisted_3 = {
  id: "cautD",
  style: {"display":"grid","gap":"8px"}
}
const _hoisted_4 = { class: "u-margin-0" }
const _hoisted_5 = { style: {"display":"flex","gap":"8px","align-items":"center"} }
const _hoisted_6 = ["onUpdate:modelValue"]
const _hoisted_7 = { style: {"display":"flex","gap":"8px","flex-wrap":"wrap","justify-content":"flex-end"} }
const _hoisted_8 = ["onClick"]
const _hoisted_9 = ["disabled", "onClick"]

return function render(_ctx, _cache) {
  return (_ctx.s)
    ? (_openBlock(), _createElementBlock("div", {
        key: 0,
        class: "mdm-caut",
        onKeydown: _withModifiers(_ctx.key, ["stop"]),
        role: "presentation"
      }, [
        _createElementVNode("div", _hoisted_2, [
          _cache[3] || (_cache[3] = _createElementVNode("h3", {
            id: "cautT",
            class: "subtitle m-0"
          }, "Caution: Sell", -1 /* CACHED */)),
          _createElementVNode("div", _hoisted_3, [
            _createElementVNode("p", _hoisted_4, _toDisplayString(_ctx.base), 1 /* TEXT */),
            (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.s.texts, (t) => {
              return (_openBlock(), _createElementBlock("p", {
                key: t,
                class: "hint u-margin-0"
              }, _toDisplayString(t), 1 /* TEXT */))
            }), 128 /* KEYED_FRAGMENT */)),
            _cache[0] || (_cache[0] = _createElementVNode("p", { class: "hint u-margin-0" }, [
              _createElementVNode("b", null, "In the game:"),
              _createTextVNode(" Sell hides the item like Hide and turns gear into gold. Dwarven Runes give no gold.")
            ], -1 /* CACHED */))
          ]),
          _createElementVNode("label", _hoisted_5, [
            _withDirectives(_createElementVNode("input", {
              type: "checkbox",
              "onUpdate:modelValue": $event => ((_ctx.ok) = $event),
              ref: "chk"
            }, null, 8 /* PROPS */, _hoisted_6), [
              [_vModelCheckbox, _ctx.ok]
            ]),
            _cache[1] || (_cache[1] = _createTextVNode()),
            _cache[2] || (_cache[2] = _createElementVNode("span", null, "I understand that matching items are sold.", -1 /* CACHED */))
          ]),
          _createElementVNode("div", _hoisted_7, [
            _createElementVNode("button", {
              type: "button",
              class: "btn",
              onClick: _ctx.no
            }, "Cancel", 8 /* PROPS */, _hoisted_8),
            _createElementVNode("button", {
              type: "button",
              class: "btn danger",
              disabled: !_ctx.ok,
              onClick: _ctx.yes
            }, "Use Sell", 8 /* PROPS */, _hoisted_9)
          ])
        ], 512 /* NEED_PATCH */)
      ], 40 /* PROPS, NEED_HYDRATION */, _hoisted_1))
    : _createCommentVNode("v-if", true)
}
};

export const checkView=Vue=>{
const { createElementVNode: _createElementVNode, toDisplayString: _toDisplayString, normalizeClass: _normalizeClass, openBlock: _openBlock, createElementBlock: _createElementBlock, createCommentVNode: _createCommentVNode, renderList: _renderList, Fragment: _Fragment, createTextVNode: _createTextVNode, withModifiers: _withModifiers } = Vue

const _hoisted_1 = ["onMousedown"]
const _hoisted_2 = ["onKeydown"]
const _hoisted_3 = { class: "mdm-head" }
const _hoisted_4 = ["onClick"]
const _hoisted_5 = ["innerHTML"]
const _hoisted_6 = {
  key: 0,
  class: "callout mdm-note"
}
const _hoisted_7 = { class: "hint chk-intro" }
const _hoisted_8 = {
  key: 1,
  class: "callout mdm-note"
}
const _hoisted_9 = {
  key: 2,
  class: "chk-list"
}
const _hoisted_10 = { class: "chk-top" }
const _hoisted_11 = { class: "chk-kind" }
const _hoisted_12 = {
  key: 0,
  class: "chk-rule"
}
const _hoisted_13 = { class: "chk-name" }
const _hoisted_14 = {
  key: 1,
  class: "chk-rule chk-rb"
}
const _hoisted_15 = { class: "chk-name" }
const _hoisted_16 = { class: "chk-why" }
const _hoisted_17 = { class: "chk-acts" }
const _hoisted_18 = ["onClick"]
const _hoisted_19 = ["onClick"]
const _hoisted_20 = ["onClick"]
const _hoisted_21 = {
  key: 3,
  class: "chk-none"
}
const _hoisted_22 = {
  key: 4,
  class: "chk-new"
}
const _hoisted_23 = { "data-noi18n": "" }
const _hoisted_24 = {
  class: "hint",
  "data-noi18n": ""
}

return function render(_ctx, _cache) {
  return (_ctx.open)
    ? (_openBlock(), _createElementBlock("div", {
        key: 0,
        class: "mdm-back",
        "data-chkui": "",
        onMousedown: _withModifiers(_ctx.close, ["self"])
      }, [
        _createElementVNode("div", {
          class: "mdm chk-dlg",
          role: "dialog",
          "aria-modal": "true",
          "aria-labelledby": "chkT",
          "aria-describedby": "chkS",
          tabindex: "-1",
          ref: "dlg",
          onKeydown: _ctx.onKey
        }, [
          _createElementVNode("header", _hoisted_3, [
            _cache[1] || (_cache[1] = _createElementVNode("h2", {
              id: "chkT",
              class: "mdm-title"
            }, "Rule check", -1 /* CACHED */)),
            _createElementVNode("span", {
              id: "chkS",
              class: _normalizeClass(["chk-status", _ctx.errors?'bad':_ctx.warns?'warn':'ok']),
              role: "status",
              "aria-live": "polite"
            }, _toDisplayString(_ctx.status), 3 /* TEXT, CLASS */),
            _createElementVNode("button", {
              type: "button",
              class: "btn mdm-x",
              onClick: _ctx.close,
              "aria-label": "Close rule check (Escape)"
            }, [
              _createElementVNode("span", {
                innerHTML: _ctx.icon('x')
              }, null, 8 /* PROPS */, _hoisted_5),
              _cache[0] || (_cache[0] = _createElementVNode("span", null, "Close", -1 /* CACHED */))
            ], 8 /* PROPS */, _hoisted_4)
          ]),
          (_ctx.easy)
            ? (_openBlock(), _createElementBlock("p", _hoisted_6, "Quick Setup builds its own rules. The check looks at your Rule Editor rules (" + _toDisplayString(_ctx.count) + ").", 1 /* TEXT */))
            : _createCommentVNode("v-if", true),
          _createElementVNode("p", _hoisted_7, _toDisplayString(_ctx.intro), 1 /* TEXT */),
          (_ctx.gone)
            ? (_openBlock(), _createElementBlock("p", _hoisted_8, _toDisplayString("Rules that use affixes, bases or uniques the game no longer has: "+_ctx.gone), 1 /* TEXT */))
            : _createCommentVNode("v-if", true),
          (_ctx.issues.length)
            ? (_openBlock(), _createElementBlock("ol", _hoisted_9, [
                (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.issues, (x, k) => {
                  return (_openBlock(), _createElementBlock("li", {
                    key: k,
                    class: _normalizeClass(["chk-card", x.sev])
                  }, [
                    _createElementVNode("div", _hoisted_10, [
                      _createElementVNode("span", _hoisted_11, _toDisplayString(_ctx.kindOf(x)), 1 /* TEXT */),
                      (x.a>=0)
                        ? (_openBlock(), _createElementBlock("span", _hoisted_12, [
                            _createTextVNode("Rule #" + _toDisplayString(x.a+1) + " ", 1 /* TEXT */),
                            _createElementVNode("span", _hoisted_13, _toDisplayString(_ctx.desc(x.a)), 1 /* TEXT */)
                          ]))
                        : _createCommentVNode("v-if", true),
                      (x.b>=0)
                        ? (_openBlock(), _createElementBlock("span", _hoisted_14, [
                            _createTextVNode("Rule #" + _toDisplayString(x.b+1) + " ", 1 /* TEXT */),
                            _createElementVNode("span", _hoisted_15, _toDisplayString(_ctx.desc(x.b)), 1 /* TEXT */)
                          ]))
                        : _createCommentVNode("v-if", true)
                    ]),
                    _createElementVNode("p", _hoisted_16, _toDisplayString(x.why), 1 /* TEXT */),
                    _createElementVNode("div", _hoisted_17, [
                      (x.a>=0)
                        ? (_openBlock(), _createElementBlock("button", {
                            key: 0,
                            type: "button",
                            class: "btn",
                            onClick: $event => (_ctx.jump(x.a))
                          }, "Jump to rule #" + _toDisplayString(x.a+1), 9 /* TEXT, PROPS */, _hoisted_18))
                        : _createCommentVNode("v-if", true),
                      (x.b>=0)
                        ? (_openBlock(), _createElementBlock("button", {
                            key: 1,
                            type: "button",
                            class: "btn",
                            onClick: $event => (_ctx.jump(x.b))
                          }, "Jump to rule #" + _toDisplayString(x.b+1), 9 /* TEXT, PROPS */, _hoisted_19))
                        : _createCommentVNode("v-if", true),
                      (x.fix&&!_ctx.easy)
                        ? (_openBlock(), _createElementBlock("button", {
                            key: 2,
                            type: "button",
                            class: "btn gold",
                            onClick: $event => (_ctx.fix(x))
                          }, _toDisplayString(_ctx.fixLabel(x)), 9 /* TEXT, PROPS */, _hoisted_20))
                        : _createCommentVNode("v-if", true)
                    ])
                  ], 2 /* CLASS */))
                }), 128 /* KEYED_FRAGMENT */))
              ]))
            : (_openBlock(), _createElementBlock("p", _hoisted_21, "No conflicts found. The filter is valid.")),
          (_ctx.news.groups.length)
            ? (_openBlock(), _createElementBlock("details", _hoisted_22, [
                _createElementVNode("summary", null, _toDisplayString("New in patch "+_ctx.news.patch), 1 /* TEXT */),
                (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.news.groups, (g) => {
                  return (_openBlock(), _createElementBlock("div", {
                    key: g[0]
                  }, [
                    _createElementVNode("h3", null, [
                      _createElementVNode("span", null, _toDisplayString(g[0]), 1 /* TEXT */),
                      _cache[2] || (_cache[2] = _createTextVNode()),
                      _createElementVNode("span", _hoisted_23, "(" + _toDisplayString(g[1].length) + ")", 1 /* TEXT */)
                    ]),
                    _createElementVNode("p", _hoisted_24, _toDisplayString(g[1].join(" · ")), 1 /* TEXT */)
                  ]))
                }), 128 /* KEYED_FRAGMENT */))
              ]))
            : _createCommentVNode("v-if", true)
        ], 40 /* PROPS, NEED_HYDRATION */, _hoisted_2)
      ], 40 /* PROPS, NEED_HYDRATION */, _hoisted_1))
    : _createCommentVNode("v-if", true)
}
};
