/* Choosing a time only builds a text to the clinic. The visit itself is not stored here. */
(function () {
  var DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var DEFAULT_SERVICES = [
    { id: "cleaning", name: "Cleaning", icon: "spark" },
    { id: "polish", name: "Polish", icon: "sparkle" },
    { id: "fluoride", name: "Fluoride", icon: "drop" },
    { id: "gum", name: "Gum check", icon: "heart" },
    { id: "screening", name: "Oral cancer screening", icon: "search" },
    { id: "night", name: "Night guards", icon: "moon" },
    { id: "whitening", name: "Whitening", icon: "sun" },
    { id: "dentist", name: "Dentist on site", icon: "tooth" },
    { id: "checkup", name: "Not sure, checkup", soft: true, icon: "chat" }
  ];
  var DEFAULT_SCHEDULE = {
    sun: { open: false, start: "10:00", end: "18:30" },
    mon: { open: true, start: "10:00", end: "18:30" },
    tue: { open: true, start: "10:00", end: "18:30" },
    wed: { open: true, start: "10:00", end: "18:30" },
    thu: { open: false, start: "10:00", end: "18:30" },
    fri: { open: true, start: "10:00", end: "13:30" },
    sat: { open: true, start: "10:00", end: "18:30" }
  };

  var config = {
    services: DEFAULT_SERVICES.map(copyService),
    schedule: copySchedule(DEFAULT_SCHEDULE),
    blocked: []
  };
  var widgets = [];
  var pendingSelect = "";
  var touched = false;
  var booted = false;

  function copyService(service) {
    return {
      id: service.id,
      name: service.name,
      icon: service.icon,
      soft: service.soft === true,
      active: service.active !== false
    };
  }

  function copySchedule(schedule) {
    var next = {};
    DAY_KEYS.forEach(function (key) {
      var day = schedule[key];
      next[key] = { open: day.open === true, start: day.start, end: day.end };
    });
    return next;
  }

  function clockLabel(value) {
    var parts = value.split(":");
    var hour = parseInt(parts[0], 10);
    var minute = parts[1];
    var suffix = hour < 12 ? "AM" : "PM";
    var shown = hour % 12;
    if (shown === 0) shown = 12;
    return shown + ":" + minute + " " + suffix;
  }

  function toMinutes(value) {
    if (typeof value !== "string" || !/^([01]\d|2[0-3]):(00|30)$/.test(value)) return null;
    var parts = value.split(":");
    return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
  }

  function fromMinutes(total) {
    var hour = Math.floor(total / 60);
    var minute = total % 60;
    return String(hour).padStart(2, "0") + ":" + String(minute).padStart(2, "0");
  }

  function slotsBetween(start, end) {
    var startMin = toMinutes(start);
    var endMin = toMinutes(end);
    if (startMin == null || endMin == null || endMin < startMin) return [];
    var list = [];
    for (var cursor = startMin; cursor <= endMin; cursor += 30) list.push(fromMinutes(cursor));
    return list;
  }

  function dateKey(date) {
    var month = String(date.getMonth() + 1).padStart(2, "0");
    var day = String(date.getDate()).padStart(2, "0");
    return date.getFullYear() + "-" + month + "-" + day;
  }

  function daySlots(date) {
    if (config.blocked.indexOf(dateKey(date)) !== -1) return [];
    var day = config.schedule[DAY_KEYS[date.getDay()]];
    if (!day || day.open !== true) return [];
    return slotsBetween(day.start, day.end);
  }

  function openDays() {
    var list = [];
    var cursor = new Date();
    cursor.setHours(12, 0, 0, 0);
    var guard = 0;
    while (list.length < 15 && guard < 120) {
      if (daySlots(cursor).length) list.push(new Date(cursor.getTime()));
      cursor.setDate(cursor.getDate() + 1);
      guard += 1;
    }
    return list;
  }

  function iconEl(name) {
    if (window.SehmbiIcons && typeof window.SehmbiIcons.create === "function") return window.SehmbiIcons.create(name);
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", "28");
    svg.setAttribute("height", "28");
    svg.setAttribute("viewBox", "0 0 28 28");
    svg.setAttribute("aria-hidden", "true");
    return svg;
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function cleanService(service) {
    if (!service || typeof service.id !== "string" || !/^[a-z0-9-]{1,40}$/.test(service.id)) return null;
    if (typeof service.name !== "string") return null;
    var name = service.name.trim();
    if (!name || name.length > 80) return null;
    return {
      id: service.id,
      name: name,
      icon: typeof service.icon === "string" ? service.icon : "tooth",
      soft: service.soft === true,
      active: service.active !== false
    };
  }

  function validSchedule(schedule) {
    if (!schedule || typeof schedule !== "object") return false;
    for (var i = 0; i < DAY_KEYS.length; i += 1) {
      var day = schedule[DAY_KEYS[i]];
      if (!day || typeof day.open !== "boolean") return false;
      if (toMinutes(day.start) == null || toMinutes(day.end) == null) return false;
      if (toMinutes(day.end) < toMinutes(day.start)) return false;
    }
    return true;
  }

  function applySiteData(data) {
    if (!data || typeof data !== "object") return;
    if (Array.isArray(data.services)) {
      var next = [];
      data.services.forEach(function (service) {
        var clean = cleanService(service);
        if (clean) next.push(clean);
      });
      if (!data.services.length || next.length) config.services = next;
    }
    if (validSchedule(data.schedule)) config.schedule = copySchedule(data.schedule);
    if (Array.isArray(data.blockedDates)) {
      config.blocked = data.blockedDates.filter(function (value) {
        return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
      });
    }
  }

  function snapshot() {
    return JSON.stringify({
      services: config.services.map(function (service) {
        return [service.id, service.name, service.icon, service.soft === true, service.active !== false];
      }),
      schedule: config.schedule,
      blocked: config.blocked.slice().sort()
    });
  }

  function centerInStrip(strip, button) {
    if (!strip || !button) return;
    var stripBox = strip.getBoundingClientRect();
    var buttonBox = button.getBoundingClientRect();
    var delta = buttonBox.left - stripBox.left - (stripBox.width - buttonBox.width) / 2;
    strip.scrollLeft += delta;
  }

  function mount(root) {
    var selected = {};
    var step = 1;
    var dayIndex = 0;
    var timeIndex = -1;
    var confirmed = false;
    var days = openDays();
    var hash = (location.hash || "").replace("#", "");
    config.services.forEach(function (service) {
      if (hash === service.id && service.active !== false) selected[service.id] = true;
    });
    widgets = widgets.filter(function (widget) { return widget.root !== root; });

    function names() {
      return config.services.filter(function (service) {
        return selected[service.id] && service.active !== false;
      }).map(function (service) { return service.name; });
    }

    function paintSteps() {
      document.querySelectorAll("[data-step-label]").forEach(function (item) {
        var on = item.getAttribute("data-step-label") === String(step);
        item.classList.toggle("is-on", on);
      });
    }

    function render() {
      days = openDays();
      if (dayIndex >= days.length) dayIndex = 0;
      var strip = root.querySelector("[data-dates]");
      var keepScroll = strip ? strip.scrollLeft : 0;
      var day = days[dayIndex];
      var chosen = names();
      var starts = day ? daySlots(day) : [];
      var bk = el("div", "bk");
      var contact = el("div", "bk-contact");
      var call = el("a", null, "Call 437-331-3532");
      call.href = "tel:+14373313532";
      var text = el("a", null, "Text 437-331-3532");
      text.href = "sms:+14373313532";
      contact.append(call, text);

      var viewport = el("div", "bk-viewport");
      var track = el("div", "bk-track");
      track.setAttribute("data-step", String(step));
      var pane1 = el("div", "bk-pane");
      var kicker = el("p", "bk-kicker");
      kicker.append(el("span", null, "1"), document.createTextNode(" Choose your service"));
      var note = el("p", "bk-note", "Select one or more.");
      var services = el("div", "bk-services");
      config.services.forEach(function (service) {
        if (service.active === false) return;
        var button = el("button", "bk-svc" + (selected[service.id] ? " is-on" : "") + (service.soft ? " is-soft" : ""));
        button.type = "button";
        button.setAttribute("data-id", service.id);
        button.setAttribute("aria-pressed", selected[service.id] ? "true" : "false");
        var check = el("span", "bk-check");
        check.setAttribute("aria-hidden", "true");
        button.append(check, iconEl(service.icon), el("strong", null, service.name));
        button.addEventListener("click", function () {
          touched = true;
          if (selected[service.id]) delete selected[service.id];
          else selected[service.id] = true;
          timeIndex = -1;
          confirmed = false;
          render();
        });
        services.append(button);
      });
      var next = el("button", "bk-next", "Next");
      next.type = "button";
      next.disabled = !chosen.length;
      next.addEventListener("click", function () {
        if (!names().length) return;
        touched = true;
        step = 2;
        render();
      });
      pane1.append(kicker, note, services, next);
      if (chosen.length) pane1.append(el("p", "bk-count", chosen.length + " selected"));

      var pane2 = el("div", "bk-pane");
      var kicker2 = el("p", "bk-kicker");
      var back = el("button", "bk-back", "Back");
      back.type = "button";
      back.addEventListener("click", function () {
        touched = true;
        step = 1;
        confirmed = false;
        render();
      });
      kicker2.append(back, document.createTextNode(" Step 2"));
      pane2.append(kicker2);
      if (!day) {
        pane2.append(el("p", "bk-note", "No open days in this range. Call or text the clinic."));
      } else {
        var dates = el("div", "bk-dates");
        dates.setAttribute("data-dates", "");
        days.forEach(function (date, index) {
          var dateButton = el("button", "bk-date" + (index === dayIndex ? " is-on" : ""));
          dateButton.type = "button";
          dateButton.setAttribute("data-day", String(index));
          dateButton.append(
            el("span", "bk-dow", DAYS[date.getDay()]),
            el("span", "bk-num", String(date.getDate())),
            el("span", "bk-mon", MONTHS[date.getMonth()])
          );
          dateButton.addEventListener("click", function () {
            touched = true;
            dayIndex = index;
            timeIndex = -1;
            confirmed = false;
            render();
            var nextStrip = root.querySelector("[data-dates]");
            var current = nextStrip && nextStrip.querySelector(".is-on");
            centerInStrip(nextStrip, current);
          });
          dates.append(dateButton);
        });
        var grid = el("div", "bk-grid");
        starts.forEach(function (time, index) {
          var slot = el("button", "bk-slot" + (!chosen.length ? " is-short" : "") + (chosen.length && index === timeIndex ? " is-on" : ""));
          slot.type = "button";
          slot.textContent = clockLabel(time);
          if (!chosen.length) {
            slot.disabled = true;
          } else {
            slot.setAttribute("data-time", String(index));
            slot.addEventListener("click", function () {
              touched = true;
              timeIndex = index;
              confirmed = false;
              render();
            });
          }
          grid.append(slot);
        });
        pane2.append(dates, grid);
        if (timeIndex >= 0 && chosen.length && starts[timeIndex]) {
          var summary = el("p", "bk-summary");
          summary.append(
            el("strong", null, chosen.join(", ")),
            document.createElement("br"),
            document.createTextNode(DAYS[day.getDay()] + " " + MONTHS[day.getMonth()] + " " + day.getDate() + " at " + clockLabel(starts[timeIndex]))
          );
          pane2.append(summary);
          var when = DAYS[day.getDay()] + " " + MONTHS[day.getMonth()] + " " + day.getDate() + " at " + clockLabel(starts[timeIndex]);
          var requestBody = "Hi, I would like to book: " + chosen.join(", ") + " on " + when + ". Name: ";
          var requestHref = "sms:+14373313532?&body=" + encodeURIComponent(requestBody);
          if (confirmed) {
            var sent = el("div", "bk-sent");
            sent.setAttribute("role", "status");
            sent.append(el("p", null, "Almost done. Send the text to confirm your visit."));
            var actions = el("div", "bk-sent-actions");
            var send = el("a", "bk-send", "Send the text");
            send.href = requestHref;
            var callLink = el("a", "ghost", "Call");
            callLink.href = "tel:+14373313532";
            actions.append(send, callLink);
            sent.append(actions);
            pane2.append(sent);
          } else {
            var slide = el("div", "slide");
            slide.setAttribute("data-slide", "");
            var fill = el("div", "slide-fill");
            var label = el("span", "slide-label", "Slide to confirm");
            var knob = el("div", "slide-knob");
            knob.setAttribute("data-knob", "");
            knob.append(document.createElement("span"));
            slide.append(fill, label, knob);
            pane2.append(slide);
          }
        }
      }
      track.append(pane1, pane2);
      viewport.append(track);
      bk.append(contact, viewport);
      root.replaceChildren(bk);
      paintSteps();
      var nextStrip = root.querySelector("[data-dates]");
      if (nextStrip && keepScroll) nextStrip.scrollLeft = keepScroll;
      var view = root.querySelector(".bk-viewport");
      var panes = root.querySelectorAll(".bk-pane");
      if (view && panes[step - 1]) view.style.height = panes[step - 1].offsetHeight + "px";
      var knob = root.querySelector("[data-knob]");
      if (knob && timeIndex >= 0) bindSlide(root.querySelector("[data-slide]"), knob, function () {
        confirmed = true;
        render();
        var send = root.querySelector(".bk-send");
        if (send) window.location.href = send.getAttribute("href");
      });
    }

    function select(id) {
      var known = config.services.some(function (service) { return service.id === id && service.active !== false; });
      if (!known) return;
      selected[id] = true;
      step = 1;
      confirmed = false;
      render();
    }

    widgets.push({ root: root, select: select });
    render();
  }

  function bindSlide(track, knob, onDone) {
    var dragging = false;
    var origin = 0;
    var max = 0;
    function point(event) {
      return event.touches ? event.touches[0].clientX : event.clientX;
    }
    function move(event) {
      if (!dragging) return;
      var x = Math.max(0, Math.min(max, point(event) - origin));
      knob.style.transform = "translateX(" + x + "px)";
      var fill = track.querySelector(".slide-fill");
      if (fill) fill.style.width = (x + 56) + "px";
      if (x > max * 0.92) knob.dataset.armed = "1";
    }
    function end() {
      if (!dragging) return;
      dragging = false;
      if (knob.dataset.armed === "1") {
        touched = true;
        onDone();
        return;
      }
      knob.style.transform = "";
      var fill = track.querySelector(".slide-fill");
      if (fill) fill.style.width = "0";
    }
    knob.addEventListener("pointerdown", function (event) {
      dragging = true;
      max = track.clientWidth - 64;
      origin = event.clientX - (knob.getBoundingClientRect().left - track.getBoundingClientRect().left);
      knob.setPointerCapture(event.pointerId);
    });
    knob.addEventListener("pointermove", move);
    knob.addEventListener("pointerup", end);
    knob.addEventListener("pointercancel", end);
  }

  document.addEventListener("click", function (event) {
    var button = event.target && event.target.closest && event.target.closest("[data-book-service]");
    if (!button) return;
    var id = button.getAttribute("data-book-service") || "";
    pendingSelect = id;
    touched = true;
    widgets.forEach(function (widget) { widget.select(id); });
    var dest = document.getElementById("book");
    if (dest) dest.scrollIntoView({ behavior: "auto", block: "start" });
  });

  function boot() {
    if (booted) return;
    booted = true;
    document.querySelectorAll("[data-booking]").forEach(mount);
    if (pendingSelect) widgets.forEach(function (widget) { widget.select(pendingSelect); });
  }

  var siteData = fetch("/api/public/site-data", {
    headers: { Accept: "application/json" },
    cache: "no-store"
  }).then(function (res) {
    return res.ok ? res.json() : null;
  }).catch(function () { return null; });

  siteData.then(function (data) {
    var before = snapshot();
    if (data) {
      try { applySiteData(data); } catch (error) { /* Keep the built-in hours and services. */ }
    }
    var changed = snapshot() !== before;
    if (!booted) {
      boot();
      return;
    }
    if (changed && !touched) {
      booted = false;
      widgets = [];
      boot();
    }
  });
  setTimeout(boot, 800);
})();
