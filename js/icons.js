(function (root) {
  var SVG = "http://www.w3.org/2000/svg";
  var ICONS = {
    tooth: [{ tag: "path", attrs: { d: "M9 5c2 0 3 1.5 5 1.5S17 5 19 5c3 0 4 4 3 8-1 4-2 10-4 10s-2-4-4-4-2 4-4 4-3-6-4-10c-1-4 0-8 3-8z" } }],
    sparkle: [
      { tag: "circle", attrs: { cx: "14", cy: "14", r: "5" } },
      { tag: "path", attrs: { d: "M14 4v3M14 21v3M4 14h3M21 14h3M7 7l2 2M19 19l2 2M21 7l-2 2M9 19l-2 2" } }
    ],
    smile: [
      { tag: "circle", attrs: { cx: "14", cy: "14", r: "8" } },
      { tag: "path", attrs: { d: "M10 12.5h.01M18 12.5h.01M10.5 16.5c1 1.4 2.2 2 3.5 2s2.5-.6 3.5-2" } }
    ],
    shield: [{ tag: "path", attrs: { d: "M14 3.5l8 3v6.2c0 4.6-3.2 7.8-8 9.3-4.8-1.5-8-4.7-8-9.3V6.5z" } }],
    heart: [{ tag: "path", attrs: { d: "M14 23s-8-5-8-11a4.5 4.5 0 0 1 8-2 4.5 4.5 0 0 1 8 2c0 6-8 11-8 11z" } }],
    calendar: [
      { tag: "path", attrs: { d: "M7 6.5h14V22H7z" } },
      { tag: "path", attrs: { d: "M7 11h14M11 4.5v4M17 4.5v4" } }
    ],
    clock: [
      { tag: "circle", attrs: { cx: "14", cy: "14", r: "8" } },
      { tag: "path", attrs: { d: "M14 9.5V14l3 2" } }
    ],
    star: [{ tag: "path", attrs: { d: "M14 4.5l2.1 4.4 4.8.7-3.5 3.4.8 4.8L14 15.6 9.8 17.8l.8-4.8L7.1 9.6l4.8-.7z" } }],
    leaf: [
      { tag: "path", attrs: { d: "M7 20C15 19 20 13.5 20 7c-6.2.2-12 4.2-13 13z" } },
      { tag: "path", attrs: { d: "M9 18c2.2-3.4 4.4-5.6 8-7" } }
    ],
    drop: [{ tag: "path", attrs: { d: "M14 4c4 5 7 8 7 12a7 7 0 0 1-14 0c0-4 3-7 7-12z" } }],
    check: [
      { tag: "circle", attrs: { cx: "14", cy: "14", r: "8" } },
      { tag: "path", attrs: { d: "M9.2 14.4l2.8 2.8 6.2-6.4" } }
    ],
    clipboard: [
      { tag: "path", attrs: { d: "M10 5.5h8v3h-8z" } },
      { tag: "path", attrs: { d: "M9 7.5H7.5V23h13V7.5H19" } },
      { tag: "path", attrs: { d: "M11 13.5h6M11 17.5h6" } }
    ],
    spark: [
      { tag: "path", attrs: { d: "M8 16c1-5 3-9 6-9s5 4 6 9" } },
      { tag: "path", attrs: { d: "M7 16h14M10 20h8" } }
    ],
    search: [
      { tag: "circle", attrs: { cx: "12", cy: "12", r: "6" } },
      { tag: "path", attrs: { d: "M17 17l6 6" } }
    ],
    moon: [{ tag: "path", attrs: { d: "M16 4a9 9 0 1 0 8 13 7 7 0 1 1-8-13z" } }],
    sun: [
      { tag: "circle", attrs: { cx: "14", cy: "14", r: "4" } },
      { tag: "path", attrs: { d: "M14 5v2.5M14 20.5V23M5 14h2.5M20.5 14H23M7.5 7.5l1.8 1.8M18.7 18.7l1.8 1.8M20.5 7.5l-1.8 1.8M9.3 18.7l-1.8 1.8" } }
    ],
    chat: [{ tag: "path", attrs: { d: "M5 6h18v11H11l-4 4v-4H5z" } }]
  };

  function create(name) {
    var spec = Object.prototype.hasOwnProperty.call(ICONS, name) ? ICONS[name] : ICONS.tooth;
    var svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("width", "28");
    svg.setAttribute("height", "28");
    svg.setAttribute("viewBox", name === "star" ? "5 2.8 18 18" : "0 0 28 28");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.6");
    svg.setAttribute("aria-hidden", "true");
    spec.forEach(function (shape) {
      var node = document.createElementNS(SVG, shape.tag);
      Object.keys(shape.attrs).forEach(function (key) {
        node.setAttribute(key, shape.attrs[key]);
      });
      svg.appendChild(node);
    });
    return svg;
  }

  root.SehmbiIcons = {
    keys: Object.keys(ICONS),
    labels: {
      tooth: "Tooth",
      sparkle: "Sparkle",
      smile: "Smile",
      shield: "Shield",
      heart: "Heart",
      calendar: "Calendar",
      clock: "Clock",
      star: "Star",
      leaf: "Leaf",
      drop: "Drop",
      check: "Check",
      clipboard: "Clipboard",
      spark: "Spark",
      search: "Search",
      moon: "Moon",
      sun: "Sun",
      chat: "Chat"
    },
    has: function (name) { return Object.prototype.hasOwnProperty.call(ICONS, name); },
    create: create
  };
})(window);
