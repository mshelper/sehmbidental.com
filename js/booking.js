/* Demo only. Sliding to confirm does not send a booking and does not contact the clinic.
   SAMPLE_TAKEN stands in for the clinic schedule until that feed is connected. */
(function () {
  var SERVICES = [
    { id: "cleaning", name: "Cleaning", minutes: 30 },
    { id: "polish", name: "Polish", minutes: 30 },
    { id: "fluoride", name: "Fluoride", minutes: 30 },
    { id: "gum", name: "Gum check", minutes: 30 },
    { id: "screening", name: "Oral cancer screening", minutes: 30 },
    { id: "night", name: "Night guards", minutes: 30 },
    { id: "whitening", name: "Whitening", minutes: 30 },
    { id: "dentist", name: "Dentist on site", minutes: 30 },
    { id: "checkup", name: "Not sure, checkup", minutes: 30, soft: true }
  ];
  var DAY_START = 9 * 60;
  var DAY_END = 17 * 60;
  var STEP = 30;
  var WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var WEEK_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function addDays(date, count) {
    var next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    next.setDate(next.getDate() + count);
    return next;
  }

  function keyOf(date) {
    var m = date.getMonth() + 1;
    var d = date.getDate();
    return date.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (d < 10 ? "0" : "") + d;
  }

  function hash(text) {
    var h = 0;
    var i;
    for (i = 0; i < text.length; i += 1) h = (h * 33 + text.charCodeAt(i)) >>> 0;
    return h;
  }

  function isTaken(dateKey, minutes) {
    var h = hash(dateKey + ":" + minutes);
    return h % 5 === 0;
  }

  function formatTime(minutes) {
    var h = Math.floor(minutes / 60);
    var m = minutes % 60;
    var suffix = h >= 12 ? "PM" : "AM";
    var hour = h % 12;
    if (hour === 0) hour = 12;
    return hour + ":" + (m < 10 ? "0" : "") + m + " " + suffix;
  }

  function upcomingDays() {
    var days = [];
    var cursor = startOfDay(new Date());
    while (days.length < 6) {
      if (cursor.getDay() !== 0 && cursor.getDay() !== 6) days.push(new Date(cursor.getTime()));
      cursor = addDays(cursor, 1);
    }
    return days;
  }

  function render(root) {
    var selected = {};
    var preset = "";
    try {
      var params = new URLSearchParams(window.location.search);
      preset = params.get("service") || sessionStorage.getItem("sehmbi-service") || "";
    } catch (err) {
      preset = "";
    }
    if (preset) selected[preset] = true;

    var days = upcomingDays();
    var dayIndex = 0;
    var chosen = null;
    var booked = false;

    root.innerHTML = "";
    var card = document.createElement("div");
    card.className = "bk";

    var svcHead = document.createElement("div");
    svcHead.className = "bk-step";
    svcHead.innerHTML = '<span>1</span> Choose your service';

    var chips = document.createElement("div");
    chips.className = "bk-chips";
    chips.setAttribute("role", "group");
    chips.setAttribute("aria-label", "Choose your service");

    var total = document.createElement("p");
    total.className = "bk-total";

    var timeHead = document.createElement("div");
    timeHead.className = "bk-step";
    timeHead.innerHTML = '<span>2</span> Pick a date and time';

    var dates = document.createElement("div");
    dates.className = "bk-dates";
    dates.setAttribute("role", "tablist");
    dates.setAttribute("aria-label", "Dates");

    var times = document.createElement("div");
    times.className = "bk-times";

    var summary = document.createElement("p");
    summary.className = "bk-summary";
    summary.setAttribute("aria-live", "polite");

    var slide = document.createElement("div");
    slide.className = "slide";
    slide.setAttribute("role", "slider");
    slide.tabIndex = 0;
    slide.setAttribute("aria-valuemin", "0");
    slide.setAttribute("aria-valuemax", "100");
    slide.setAttribute("aria-valuenow", "0");
    slide.setAttribute("aria-label", "Slide to confirm");
    slide.innerHTML = '<div class="slide-fill"></div><div class="slide-label">Slide to confirm</div><div class="slide-knob" aria-hidden="true"><span></span></div>';

    function chosenList() {
      return SERVICES.filter(function (item) { return selected[item.id]; });
    }

    function duration() {
      return chosenList().reduce(function (sum, item) { return sum + item.minutes; }, 0);
    }

    function names() {
      var list = chosenList();
      if (!list.length) return "";
      if (list.length === 1) return list[0].name;
      if (list.length === 2) return list[0].name + " + " + list[1].name;
      return list.slice(0, -1).map(function (item) { return item.name; }).join(", ") + " + " + list[list.length - 1].name;
    }

    function fits(dateKey, start, minutes) {
      if (!minutes) return false;
      var t;
      for (t = start; t < start + minutes; t += STEP) {
        if (t < DAY_START || t + STEP > DAY_END) return false;
        if (isTaken(dateKey, t)) return false;
      }
      return true;
    }

    function paintTotal() {
      var mins = duration();
      var label = names();
      if (!mins) {
        total.textContent = "Each service is 30 min. Pick one or more.";
        return;
      }
      total.textContent = label + " = " + mins + " min";
    }

    function paintSummary() {
      var day = days[dayIndex];
      var mins = duration();
      if (booked && chosen) {
        summary.textContent = names() + ", " + mins + " min, " + WEEK[day.getDay()] + " " + day.getDate() + " " + MONTH_SHORT[day.getMonth()] + " at " + formatTime(chosen) + ".";
        return;
      }
      if (!mins) {
        summary.textContent = "Your booking will show here.";
        return;
      }
      if (chosen == null) {
        summary.textContent = names() + ", " + mins + " min. Choose a time that fits.";
        return;
      }
      summary.textContent = names() + ", " + mins + " min, " + WEEK[day.getDay()] + " " + day.getDate() + " " + MONTH[day.getMonth()] + " at " + formatTime(chosen) + ".";
    }

    function paintTimes() {
      times.innerHTML = "";
      var day = days[dayIndex];
      var dateKey = keyOf(day);
      var mins = duration();
      var label = document.createElement("p");
      label.className = "bk-when";
      label.textContent = WEEK[day.getDay()] + ", " + MONTH[day.getMonth()] + " " + day.getDate();
      times.appendChild(label);
      var grid = document.createElement("div");
      grid.className = "bk-grid";
      var start;
      for (start = DAY_START; start < DAY_END; start += STEP) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "bk-slot";
        var taken = isTaken(dateKey, start);
        var ok = fits(dateKey, start, mins);
        if (taken) {
          button.disabled = true;
          button.className += " is-taken";
          button.innerHTML = "<s>" + formatTime(start) + "</s> <small>Taken</small>";
        } else if (!ok) {
          button.disabled = true;
          button.className += " is-short";
          button.textContent = formatTime(start);
          button.setAttribute("aria-label", formatTime(start) + ", not enough time");
        } else {
          button.textContent = formatTime(start);
          if (chosen === start) button.className += " is-on";
          button.setAttribute("aria-pressed", chosen === start ? "true" : "false");
          (function (value) {
            button.addEventListener("click", function () {
              if (booked) return;
              chosen = value;
              paintTimes();
              paintSummary();
            });
          })(start);
        }
        grid.appendChild(button);
      }
      times.appendChild(grid);
    }

    function paintDates() {
      dates.innerHTML = "";
      days.forEach(function (day, index) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "bk-date" + (index === dayIndex ? " is-on" : "");
        button.setAttribute("role", "tab");
        button.setAttribute("aria-selected", index === dayIndex ? "true" : "false");
        button.innerHTML = '<span class="bk-dow">' + WEEK_SHORT[day.getDay()] + '</span><span class="bk-num">' + day.getDate() + "</span>";
        button.addEventListener("click", function () {
          if (booked) return;
          dayIndex = index;
          chosen = null;
          paintDates();
          paintTimes();
          paintSummary();
        });
        dates.appendChild(button);
      });
    }

    function paintChips() {
      chips.innerHTML = "";
      SERVICES.forEach(function (item) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "bk-chip" + (selected[item.id] ? " is-on" : "") + (item.soft ? " is-soft" : "");
        button.setAttribute("aria-pressed", selected[item.id] ? "true" : "false");
        button.textContent = item.name;
        button.addEventListener("click", function () {
          if (booked) return;
          selected[item.id] = !selected[item.id];
          chosen = null;
          paintChips();
          paintTotal();
          paintTimes();
          paintSummary();
        });
        chips.appendChild(button);
      });
    }

    function setSlide(progress, bouncing) {
      var fill = slide.querySelector(".slide-fill");
      var knob = slide.querySelector(".slide-knob");
      var label = slide.querySelector(".slide-label");
      progress = Math.max(0, Math.min(1, progress));
      fill.style.width = (progress * 100) + "%";
      knob.style.left = "calc(" + (progress * 100) + "% - " + (progress * 64) + "px)";
      slide.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
      if (!bouncing) label.textContent = progress > 0.08 ? "" : "Slide to confirm";
    }

    function finish() {
      booked = true;
      slide.classList.add("is-done");
      slide.querySelector(".slide-label").textContent = "Booked";
      slide.setAttribute("aria-valuenow", "100");
      setSlide(1);
      paintSummary();
      chips.querySelectorAll("button").forEach(function (button) { button.disabled = true; });
    }

    function release(progress) {
      if (booked) return;
      if (progress >= 0.92 && duration() && chosen != null) {
        finish();
        return;
      }
      var start = progress;
      var t0 = performance.now();
      function back(now) {
        var t = Math.min(1, (now - t0) / 420);
        var bounce = Math.sin(t * Math.PI * 2.2) * (1 - t) * 0.08;
        setSlide(start * (1 - t) + bounce, true);
        if (t < 1) requestAnimationFrame(back);
        else setSlide(0);
      }
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setSlide(0);
      else requestAnimationFrame(back);
    }

    var dragging = false;
    var origin = 0;

    function point(event) {
      var touch = event.touches ? event.touches[0] : event;
      var rect = slide.getBoundingClientRect();
      return (touch.clientX - rect.left) / rect.width;
    }

    slide.addEventListener("pointerdown", function (event) {
      if (booked || !duration() || chosen == null) return;
      dragging = true;
      slide.setPointerCapture(event.pointerId);
      origin = point(event);
      setSlide(origin);
    });
    slide.addEventListener("pointermove", function (event) {
      if (!dragging) return;
      setSlide(point(event));
    });
    slide.addEventListener("pointerup", function (event) {
      if (!dragging) return;
      dragging = false;
      release(point(event));
    });
    slide.addEventListener("pointercancel", function () {
      dragging = false;
      release(0);
    });
    slide.addEventListener("keydown", function (event) {
      if (booked) return;
      var now = Number(slide.getAttribute("aria-valuenow")) / 100;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        now = Math.min(1, now + 0.1);
        setSlide(now);
        if (now >= 0.92) finish();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        setSlide(Math.max(0, now - 0.1));
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (duration() && chosen != null) finish();
      }
    });

    paintChips();
    paintTotal();
    paintDates();
    paintTimes();
    paintSummary();
    card.appendChild(svcHead);
    card.appendChild(chips);
    card.appendChild(total);
    card.appendChild(timeHead);
    card.appendChild(dates);
    card.appendChild(times);
    card.appendChild(summary);
    card.appendChild(slide);
    root.appendChild(card);

    root._preselect = function (id) {
      if (booked) return;
      if (!SERVICES.some(function (item) { return item.id === id; })) return;
      selected[id] = true;
      chosen = null;
      paintChips();
      paintTotal();
      paintTimes();
      paintSummary();
    };
  }

  var mounts = [];
  document.querySelectorAll("[data-booking]").forEach(function (root) {
    render(root);
    mounts.push(root);
  });

  window.SehmbiBooking = {
    preselect: function (id) {
      try { sessionStorage.setItem("sehmbi-service", id); } catch (err) {}
      mounts.forEach(function (root) {
        if (root._preselect) root._preselect(id);
      });
    }
  };

  document.addEventListener("click", function (event) {
    var button = event.target.closest("[data-book-service]");
    if (!button) return;
    var id = button.getAttribute("data-book-service");
    window.SehmbiBooking.preselect(id);
    var dest = document.getElementById("book");
    if (!dest) return;
    event.preventDefault();
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (window.lenis && !reduce) window.lenis.scrollTo(dest, { offset: -72 });
    else dest.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  });
})();
