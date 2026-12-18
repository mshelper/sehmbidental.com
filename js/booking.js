/* Choosing a time only builds a text to the clinic. Nothing is stored here. */
(function () {
  var SERVICES = [
    { id: "cleaning", name: "Cleaning", icon: "spark" },
    { id: "polish", name: "Polish", icon: "shine" },
    { id: "fluoride", name: "Fluoride", icon: "drop" },
    { id: "gum", name: "Gum check", icon: "heart" },
    { id: "screening", name: "Oral cancer screening", icon: "search" },
    { id: "night", name: "Night guards", icon: "moon" },
    { id: "whitening", name: "Whitening", icon: "sun" },
    { id: "dentist", name: "Dentist on site", icon: "tooth" },
    { id: "checkup", name: "Not sure, checkup", soft: true, icon: "chat" }
  ];

  var LONG_SLOTS = ["10:00", "10:30", "11:00", "11:30", "12:00", "12:30", "13:00", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30", "18:00", "18:30"];
  var FRIDAY_SLOTS = ["10:00", "10:30", "11:00", "11:30", "12:00", "12:30", "13:00", "13:30"];
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function clockLabel(value) {
    var parts = value.split(":");
    var hour = parseInt(parts[0], 10);
    var minute = parts[1];
    var suffix = hour < 12 ? "AM" : "PM";
    var shown = hour % 12;
    if (shown === 0) shown = 12;
    return shown + ":" + minute + " " + suffix;
  }
  var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  function icon(name) {
    var common = 'width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"';
    if (name === "shine") return '<svg ' + common + '><circle cx="14" cy="14" r="5"/><path d="M14 4v3M14 21v3M4 14h3M21 14h3M7 7l2 2M19 19l2 2M21 7l-2 2M9 19l-2 2"/></svg>';
    if (name === "drop") return '<svg ' + common + '><path d="M14 4c4 5 7 8 7 12a7 7 0 0 1-14 0c0-4 3-7 7-12z"/></svg>';
    if (name === "heart") return '<svg ' + common + '><path d="M14 23s-8-5-8-11a4.5 4.5 0 0 1 8-2 4.5 4.5 0 0 1 8 2c0 6-8 11-8 11z"/></svg>';
    if (name === "search") return '<svg ' + common + '><circle cx="12" cy="12" r="6"/><path d="M17 17l6 6"/></svg>';
    if (name === "moon") return '<svg ' + common + '><path d="M16 4a9 9 0 1 0 8 13 7 7 0 1 1-8-13z"/></svg>';
    if (name === "sun") return '<svg ' + common + '><circle cx="14" cy="14" r="4"/><path d="M14 5v2.5M14 20.5V23M5 14h2.5M20.5 14H23M7.5 7.5l1.8 1.8M18.7 18.7l1.8 1.8M20.5 7.5l-1.8 1.8M9.3 18.7l-1.8 1.8"/></svg>';
    if (name === "tooth") return '<svg ' + common + '><path d="M9 5c2 0 3 1.5 5 1.5S17 5 19 5c3 0 4 4 3 8-1 4-2 10-4 10s-2-4-4-4-2 4-4 4-3-6-4-10c-1-4 0-8 3-8z"/></svg>';
    if (name === "chat") return '<svg ' + common + '><path d="M5 6h18v11H11l-4 4v-4H5z"/></svg>';
    return '<svg ' + common + '><path d="M8 16c1-5 3-9 6-9s5 4 6 9"/><path d="M7 16h14M10 20h8"/></svg>';
  }

  function daySlots(date) {
    var day = date.getDay();
    if (day === 5) return FRIDAY_SLOTS;
    if (day === 1 || day === 2 || day === 3 || day === 6) return LONG_SLOTS;
    return [];
  }

  function openDays() {
    var list = [];
    var cursor = new Date();
    cursor.setHours(12, 0, 0, 0);
    var guard = 0;
    while (list.length < 15 && guard < 40) {
      var day = cursor.getDay();
      if (day !== 0 && day !== 4) list.push(new Date(cursor.getTime()));
      cursor.setDate(cursor.getDate() + 1);
      guard += 1;
    }
    return list;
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
    SERVICES.forEach(function (service) {
      if (hash === service.id) selected[service.id] = true;
    });

    function names() {
      return SERVICES.filter(function (service) { return selected[service.id]; }).map(function (service) { return service.name; });
    }

    function paintSteps() {
      document.querySelectorAll("[data-step-label]").forEach(function (item) {
        var on = item.getAttribute("data-step-label") === String(step);
        item.classList.toggle("is-on", on);
      });
    }

    function render() {
      var strip = root.querySelector("[data-dates]");
      var keepScroll = strip ? strip.scrollLeft : 0;
      var day = days[dayIndex];
      var chosen = names();
      var serviceCards = SERVICES.map(function (service) {
        var on = selected[service.id] ? " is-on" : "";
        var soft = service.soft ? " is-soft" : "";
        return '<button type="button" class="bk-svc' + on + soft + '" data-id="' + service.id + '" aria-pressed="' + (selected[service.id] ? "true" : "false") + '">' +
          '<span class="bk-check" aria-hidden="true"></span>' +
          icon(service.icon) +
          '<strong>' + service.name + '</strong></button>';
      }).join("");

      var dateButtons = days.map(function (date, index) {
        var on = index === dayIndex ? " is-on" : "";
        return '<button type="button" class="bk-date' + on + '" data-day="' + index + '">' +
          '<span class="bk-dow">' + DAYS[date.getDay()] + '</span>' +
          '<span class="bk-num">' + date.getDate() + '</span>' +
          '<span class="bk-mon">' + MONTHS[date.getMonth()] + '</span></button>';
      }).join("");

      var starts = daySlots(day);
      var slots = starts.map(function (time, index) {
        var on = index === timeIndex ? " is-on" : "";
        if (!chosen.length) return '<button type="button" class="bk-slot is-short" disabled>' + clockLabel(time) + '</button>';
        return '<button type="button" class="bk-slot' + on + '" data-time="' + index + '">' + clockLabel(time) + '</button>';
      }).join("");

      var summary = "";
      if (timeIndex >= 0 && chosen.length && starts[timeIndex]) {
        summary = '<p class="bk-summary"><strong>' + chosen.join(", ") + '</strong><br>' +
          DAYS[day.getDay()] + ' ' + MONTHS[day.getMonth()] + ' ' + day.getDate() + ' at ' + clockLabel(starts[timeIndex]) + '</p>';
      }

      var requestHref = "";
      if (timeIndex >= 0 && chosen.length && starts[timeIndex]) {
        var when = DAYS[day.getDay()] + " " + MONTHS[day.getMonth()] + " " + day.getDate() + " at " + clockLabel(starts[timeIndex]);
        var requestBody = "Hi, I would like to book: " + chosen.join(", ") + " on " + when + ". Name: ";
        requestHref = "sms:+14373313532?&body=" + encodeURIComponent(requestBody);
      }
      var slide = "";
      if (confirmed) {
        slide = '<div class="bk-sent" role="status"><p>Almost done. Send the text to confirm your visit.</p><div class="bk-sent-actions"><a class="bk-send" href="' + requestHref + '">Send the text</a><a class="ghost" href="tel:+14373313532">Call</a></div></div>';
      } else if (timeIndex >= 0) {
        slide = '<div class="slide" data-slide><div class="slide-fill"></div><span class="slide-label">Slide to confirm</span><div class="slide-knob" data-knob><span></span></div></div>';
      }

      var countLine = chosen.length
        ? '<p class="bk-count">' + chosen.length + ' selected</p>'
        : '';
      var phoneRow =
        '<div class="bk-contact">' +
          '<a href="tel:+14373313532">Call 437-331-3532</a>' +
          '<a href="sms:+14373313532">Text 437-331-3532</a>' +
        '</div>';

      root.innerHTML =
        '<div class="bk">' +
          phoneRow +
          '<div class="bk-viewport">' +
            '<div class="bk-track" data-step="' + step + '">' +
              '<div class="bk-pane">' +
                '<p class="bk-kicker"><span>1</span> Choose your service</p>' +
                '<p class="bk-note">Select one or more.</p>' +
                '<div class="bk-services">' + serviceCards + '</div>' +
                '<button type="button" class="bk-next" data-next ' + (chosen.length ? '' : 'disabled') + '>Next</button>' +
                countLine +
              '</div>' +
              '<div class="bk-pane">' +
                '<p class="bk-kicker"><button type="button" class="bk-back" data-back>Back</button> Step 2</p>' +
                '<div class="bk-dates" data-dates>' + dateButtons + '</div>' +
                '<div class="bk-grid">' + slots + '</div>' +
                summary +
                slide +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      paintSteps();
      var nextStrip = root.querySelector("[data-dates]");
      if (nextStrip && keepScroll) nextStrip.scrollLeft = keepScroll;
      var view = root.querySelector(".bk-viewport");
      var panes = root.querySelectorAll(".bk-pane");
      if (view && panes[step - 1]) view.style.height = panes[step - 1].offsetHeight + "px";
      root.querySelectorAll(".bk-svc").forEach(function (button) {
        button.addEventListener("click", function () {
          var id = button.getAttribute("data-id");
          if (selected[id]) delete selected[id];
          else selected[id] = true;
          timeIndex = -1;
          confirmed = false;
          render();
        });
      });
      var next = root.querySelector("[data-next]");
      if (next) next.addEventListener("click", function () {
        if (!names().length) return;
        step = 2;
        render();
      });
      var back = root.querySelector("[data-back]");
      if (back) back.addEventListener("click", function () {
        step = 1;
        confirmed = false;
        render();
      });
      root.querySelectorAll("[data-day]").forEach(function (button) {
        button.addEventListener("click", function () {
          dayIndex = parseInt(button.getAttribute("data-day"), 10);
          timeIndex = -1;
          confirmed = false;
          render();
          var strip = root.querySelector("[data-dates]");
          var current = strip && strip.querySelector(".is-on");
          centerInStrip(strip, current);
        });
      });
      root.querySelectorAll("[data-time]").forEach(function (button) {
        button.addEventListener("click", function () {
          timeIndex = parseInt(button.getAttribute("data-time"), 10);
          confirmed = false;
          render();
        });
      });
      var knob = root.querySelector("[data-knob]");
      if (knob && timeIndex >= 0) bindSlide(root.querySelector("[data-slide]"), knob);
    }

    function bindSlide(track, knob) {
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
          confirmed = true;
          render();
          var send = root.querySelector(".bk-send");
          if (send) window.location.href = send.getAttribute("href");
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

    document.querySelectorAll("[data-book-service]").forEach(function (button) {
      button.addEventListener("click", function () {
        var id = button.getAttribute("data-book-service");
        selected[id] = true;
        step = 1;
        confirmed = false;
        render();
        var dest = document.getElementById("book");
        if (dest) dest.scrollIntoView({ behavior: "auto", block: "start" });
      });
    });

    render();
  }

  document.querySelectorAll("[data-booking]").forEach(mount);
})();
