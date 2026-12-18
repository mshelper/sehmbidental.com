(function () {
  var loginView = document.getElementById("login-view");
  var appView = document.getElementById("app-view");
  var loginForm = document.getElementById("login-form");
  if (!loginView || !appView || !loginForm || !window.SehmbiIcons) return;

  var loginError = document.getElementById("login-error");
  var userInput = document.getElementById("admin-user");
  var passInput = document.getElementById("admin-pass");
  var reviewList = document.getElementById("review-list");
  var reviewStatus = document.getElementById("review-status");
  var hoursForm = document.getElementById("hours-form");
  var serviceList = document.getElementById("service-list");
  var serviceStatus = document.getElementById("service-status");
  var state = { reviews: [], config: null, filter: "all" };
  var DAY_ROWS = [
    ["sun", "Sunday"],
    ["mon", "Monday"],
    ["tue", "Tuesday"],
    ["wed", "Wednesday"],
    ["thu", "Thursday"],
    ["fri", "Friday"],
    ["sat", "Saturday"]
  ];

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function clockLabel(value) {
    var parts = String(value || "").split(":");
    var hour = parseInt(parts[0], 10);
    var minute = parts[1] || "00";
    if (!Number.isFinite(hour)) return value;
    var suffix = hour < 12 ? "AM" : "PM";
    var shown = hour % 12;
    if (shown === 0) shown = 12;
    return shown + ":" + minute + " " + suffix;
  }

  function timeValues(selected) {
    var values = [];
    for (var hour = 6; hour <= 21; hour += 1) {
      values.push(String(hour).padStart(2, "0") + ":00");
      if (hour !== 21) values.push(String(hour).padStart(2, "0") + ":30");
    }
    if (selected && values.indexOf(selected) === -1 && /^([01]\d|2[0-3]):(00|30)$/.test(selected)) values.push(selected);
    values.sort();
    return values;
  }

  function stamp(iso) {
    var date = new Date(iso);
    if (isNaN(date.getTime())) return "";
    try {
      return new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Toronto",
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true
      }).format(date).replace(/[\u2013\u2014]/g, " ");
    } catch (error) {
      return date.toUTCString();
    }
  }

  function stars(rating) {
    var row = el("p", "review-stars");
    row.setAttribute("aria-label", rating + " out of 5 stars");
    for (var i = 1; i <= 5; i += 1) {
      var mark = el("span", i <= rating ? "is-on" : "is-off");
      mark.appendChild(window.SehmbiIcons.create("star"));
      row.appendChild(mark);
    }
    return row;
  }

  function api(url, options) {
    var opts = options || {};
    opts.headers = Object.assign({ Accept: "application/json" }, opts.headers || {});
    opts.credentials = "same-origin";
    return fetch(url, opts).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) {
          var error = new Error(data && typeof data.error === "string" ? data.error : "Request failed.");
          error.status = res.status;
          throw error;
        }
        return data;
      });
    });
  }

  function showLogin(message) {
    appView.hidden = true;
    loginView.hidden = false;
    loginError.textContent = message || "";
  }

  function showApp() {
    loginView.hidden = true;
    appView.hidden = false;
  }

  function setTab(name) {
    document.querySelectorAll("[data-tab]").forEach(function (button) {
      var on = button.getAttribute("data-tab") === name;
      button.classList.toggle("is-on", on);
      button.setAttribute("aria-selected", on ? "true" : "false");
      button.tabIndex = on ? 0 : -1;
    });
    ["reviews", "availability", "services"].forEach(function (panel) {
      var node = document.getElementById("panel-" + panel);
      if (node) node.hidden = panel !== name;
    });
  }

  document.querySelectorAll("[data-tab]").forEach(function (button) {
    button.addEventListener("click", function () {
      setTab(button.getAttribute("data-tab"));
    });
  });

  function filteredReviews() {
    return state.reviews.filter(function (review) {
      if (state.filter === "pending") return review.approved !== true;
      if (state.filter === "shown") return review.approved === true;
      return true;
    });
  }

  function renderReviews() {
    reviewList.replaceChildren();
    var reviews = filteredReviews();
    if (!reviews.length) {
      reviewList.appendChild(el("p", "admin-empty", "No reviews in this view."));
      return;
    }
    reviews.forEach(function (review) {
      var card = el("article", "admin-card");
      card.append(el("p", "admin-kicker", review.approved ? "Shown on site" : "Pending"));
      card.append(stars(review.rating));
      var quote = el("p", "admin-copy");
      quote.textContent = review.comment;
      var meta = el("p", "admin-meta");
      meta.append(el("strong", null, review.name), document.createTextNode(" " + stamp(review.createdAt)));
      var actions = el("div", "admin-actions");
      var toggle = el("button", "admin-ghost", review.approved ? "Hide from homepage" : "Show on homepage");
      toggle.type = "button";
      toggle.setAttribute("aria-pressed", review.approved ? "true" : "false");
      var remove = el("button", "admin-danger", "Delete");
      remove.type = "button";
      var confirm = el("div", "admin-confirm");
      confirm.hidden = true;
      confirm.append(el("p", null, "Delete this review?"));
      var yes = el("button", "admin-danger", "Yes, delete");
      yes.type = "button";
      var no = el("button", "admin-ghost", "Cancel");
      no.type = "button";
      confirm.append(yes, no);
      toggle.addEventListener("click", function () {
        reviewStatus.textContent = "";
        api("/api/admin/reviews", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: review.id, approved: !review.approved })
        }).then(function (data) {
          state.reviews = data.reviews || [];
          renderReviews();
        }).catch(function (error) {
          reviewStatus.textContent = error.message;
        });
      });
      remove.addEventListener("click", function () { confirm.hidden = false; });
      no.addEventListener("click", function () { confirm.hidden = true; });
      yes.addEventListener("click", function () {
        api("/api/admin/reviews", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: review.id })
        }).then(function (data) {
          state.reviews = data.reviews || [];
          renderReviews();
        }).catch(function (error) {
          reviewStatus.textContent = error.message;
        });
      });
      actions.append(toggle, remove);
      card.append(quote, meta, actions, confirm);
      reviewList.appendChild(card);
    });
  }

  document.querySelectorAll("[data-filter]").forEach(function (button) {
    button.addEventListener("click", function () {
      state.filter = button.getAttribute("data-filter");
      document.querySelectorAll("[data-filter]").forEach(function (item) {
        item.classList.toggle("is-on", item === button);
      });
      renderReviews();
    });
  });

  function fillSelect(select, selected) {
    select.replaceChildren();
    timeValues(selected).forEach(function (value) {
      var option = el("option", null, clockLabel(value));
      option.value = value;
      if (value === selected) option.selected = true;
      select.appendChild(option);
    });
  }

  function renderHours() {
    var schedule = state.config.schedule;
    hoursForm.replaceChildren();
    DAY_ROWS.forEach(function (row) {
      var key = row[0];
      var day = schedule[key];
      var line = el("div", "day-row");
      line.appendChild(el("p", "day-name", row[1]));
      var toggle = el("button", "admin-ghost" + (day.open ? " is-on" : ""), day.open ? "Open" : "Closed");
      toggle.type = "button";
      toggle.setAttribute("aria-pressed", day.open ? "true" : "false");
      var start = document.createElement("select");
      var end = document.createElement("select");
      start.setAttribute("aria-label", row[1] + " start time");
      end.setAttribute("aria-label", row[1] + " end time");
      fillSelect(start, day.start);
      fillSelect(end, day.end);
      start.disabled = !day.open;
      end.disabled = !day.open;
      toggle.addEventListener("click", function () {
        day.open = !day.open;
        toggle.textContent = day.open ? "Open" : "Closed";
        toggle.classList.toggle("is-on", day.open);
        toggle.setAttribute("aria-pressed", day.open ? "true" : "false");
        start.disabled = !day.open;
        end.disabled = !day.open;
      });
      start.addEventListener("change", function () { day.start = start.value; });
      end.addEventListener("change", function () { day.end = end.value; });
      var times = el("div", "day-times");
      times.append(el("label", null, "Start"), start, el("label", null, "End"), end);
      line.append(toggle, times);
      hoursForm.appendChild(line);
    });
    var blocked = el("div", "blocked");
    blocked.appendChild(el("h3", null, "Blocked dates"));
    blocked.appendChild(el("p", "admin-note", "Add a day off as YYYY-MM-DD. Those dates disappear from booking."));
    var list = el("ul", "blocked-list");
    function paintDates() {
      list.replaceChildren();
      state.config.blockedDates.forEach(function (value) {
        var item = document.createElement("li");
        item.appendChild(el("span", null, value));
        var remove = el("button", "admin-ghost", "Remove");
        remove.type = "button";
        remove.addEventListener("click", function () {
          state.config.blockedDates = state.config.blockedDates.filter(function (date) { return date !== value; });
          paintDates();
        });
        item.appendChild(remove);
        list.appendChild(item);
      });
      if (!state.config.blockedDates.length) list.appendChild(el("li", "admin-empty", "No blocked dates."));
    }
    paintDates();
    var addRow = el("div", "blocked-add");
    var dateInput = document.createElement("input");
    dateInput.type = "date";
    dateInput.setAttribute("aria-label", "Date to block");
    var add = el("button", "admin-ghost", "Add date");
    add.type = "button";
    add.addEventListener("click", function () {
      var value = dateInput.value;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        document.getElementById("hours-status").textContent = "Choose a valid date.";
        return;
      }
      if (state.config.blockedDates.indexOf(value) === -1) state.config.blockedDates.push(value);
      state.config.blockedDates.sort();
      dateInput.value = "";
      paintDates();
    });
    addRow.append(dateInput, add);
    blocked.append(list, addRow);
    hoursForm.appendChild(blocked);
  }

  function slugify(name) {
    var base = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32);
    if (!base) base = "service";
    var id = base;
    var n = 2;
    var ids = state.config.services.map(function (service) { return service.id; });
    while (ids.indexOf(id) !== -1) {
      id = (base + "-" + n).slice(0, 40);
      n += 1;
    }
    return id;
  }

  function renderServices() {
    serviceList.replaceChildren();
    state.config.services.forEach(function (service, index) {
      var card = el("article", "admin-card");
      var name = document.createElement("input");
      name.type = "text";
      name.maxLength = 80;
      name.value = service.name;
      name.setAttribute("aria-label", "Service name");
      name.addEventListener("input", function () { service.name = name.value; });
      var description = document.createElement("textarea");
      description.maxLength = 400;
      description.value = service.description;
      description.setAttribute("aria-label", "Service description");
      description.addEventListener("input", function () { service.description = description.value; });
      var iconRow = el("div", "icon-row");
      var current = el("span", "icon-current");
      current.appendChild(window.SehmbiIcons.create(service.icon));
      var change = el("button", "admin-ghost", "Choose icon");
      change.type = "button";
      change.setAttribute("aria-expanded", "false");
      var picker = el("div", "icon-picker");
      picker.hidden = true;
      window.SehmbiIcons.keys.forEach(function (key) {
        var choice = document.createElement("button");
        choice.type = "button";
        choice.className = "icon-choice" + (key === service.icon ? " is-on" : "");
        choice.setAttribute("aria-label", window.SehmbiIcons.labels[key] || key);
        choice.setAttribute("aria-pressed", key === service.icon ? "true" : "false");
        choice.appendChild(window.SehmbiIcons.create(key));
        choice.addEventListener("click", function () {
          service.icon = key;
          current.replaceChildren(window.SehmbiIcons.create(key));
          picker.querySelectorAll("button").forEach(function (button) {
            var on = button === choice;
            button.classList.toggle("is-on", on);
            button.setAttribute("aria-pressed", on ? "true" : "false");
          });
        });
        picker.appendChild(choice);
      });
      change.addEventListener("click", function () {
        picker.hidden = !picker.hidden;
        change.setAttribute("aria-expanded", picker.hidden ? "false" : "true");
      });
      iconRow.append(current, change);
      var active = el("button", "admin-ghost" + (service.active ? " is-on" : ""), service.active ? "Active" : "Hidden");
      active.type = "button";
      active.setAttribute("aria-pressed", service.active ? "true" : "false");
      active.addEventListener("click", function () {
        service.active = !service.active;
        active.textContent = service.active ? "Active" : "Hidden";
        active.classList.toggle("is-on", service.active);
        active.setAttribute("aria-pressed", service.active ? "true" : "false");
      });
      var move = el("div", "admin-actions");
      var up = el("button", "admin-ghost", "Move up");
      var down = el("button", "admin-ghost", "Move down");
      var remove = el("button", "admin-danger", "Remove");
      up.type = "button";
      down.type = "button";
      remove.type = "button";
      up.disabled = index === 0;
      down.disabled = index === state.config.services.length - 1;
      up.addEventListener("click", function () {
        var list = state.config.services;
        var item = list[index];
        list[index] = list[index - 1];
        list[index - 1] = item;
        renderServices();
      });
      down.addEventListener("click", function () {
        var list = state.config.services;
        var item = list[index];
        list[index] = list[index + 1];
        list[index + 1] = item;
        renderServices();
      });
      remove.addEventListener("click", function () {
        var ask = card.querySelector(".admin-confirm");
        if (ask) {
          ask.hidden = false;
          return;
        }
        var confirm = el("div", "admin-confirm");
        confirm.append(el("p", null, "Remove this service?"));
        var yes = el("button", "admin-danger", "Yes, remove");
        var no = el("button", "admin-ghost", "Cancel");
        yes.type = "button";
        no.type = "button";
        yes.addEventListener("click", function () {
          state.config.services.splice(index, 1);
          renderServices();
        });
        no.addEventListener("click", function () { confirm.hidden = true; });
        confirm.append(yes, no);
        card.appendChild(confirm);
      });
      move.append(up, down, remove);
      card.append(name, description, iconRow, picker, active, move);
      serviceList.appendChild(card);
    });
  }

  document.getElementById("add-service").addEventListener("click", function () {
    var name = "New service";
    state.config.services.push({
      id: slugify(name),
      name: name,
      description: "Tell patients what this visit includes.",
      icon: "tooth",
      active: true,
      soft: false
    });
    renderServices();
  });

  document.getElementById("save-services").addEventListener("click", function () {
    serviceStatus.textContent = "Saving...";
    var payload = state.config.services.map(function (service) {
      return {
        id: service.id,
        name: service.name.trim(),
        description: service.description.trim(),
        icon: service.icon,
        active: service.active === true,
        soft: service.soft === true
      };
    });
    api("/api/admin/services", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ services: payload })
    }).then(function (data) {
      state.config.services = data.config.services;
      renderServices();
      serviceStatus.textContent = "Services saved. The site will use them on the next visit.";
    }).catch(function (error) {
      serviceStatus.textContent = error.message;
    });
  });

  document.getElementById("save-hours").addEventListener("click", function () {
    var status = document.getElementById("hours-status");
    var schedule = state.config.schedule;
    for (var i = 0; i < DAY_ROWS.length; i += 1) {
      var key = DAY_ROWS[i][0];
      var day = schedule[key];
      if (day.start > day.end) {
        status.textContent = DAY_ROWS[i][1] + " needs an end time after the start time.";
        return;
      }
    }
    status.textContent = "Saving...";
    api("/api/admin/availability", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        schedule: schedule,
        blockedDates: state.config.blockedDates.slice()
      })
    }).then(function (data) {
      state.config.schedule = data.config.schedule;
      state.config.blockedDates = data.config.blockedDates;
      renderHours();
      status.textContent = "Hours saved. Booking uses them on the next visit.";
    }).catch(function (error) {
      status.textContent = error.message;
    });
  });

  document.getElementById("logout").addEventListener("click", function () {
    api("/api/admin/logout", { method: "POST" }).catch(function () {}).then(function () {
      state.reviews = [];
      state.config = null;
      passInput.value = "";
      showLogin("");
    });
  });

  loginForm.addEventListener("submit", function (event) {
    event.preventDefault();
    loginError.textContent = "";
    var submit = loginForm.querySelector("[type=submit]");
    submit.disabled = true;
    api("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: userInput.value,
        password: passInput.value
      })
    }).then(function () {
      passInput.value = "";
      return loadData();
    }).catch(function (error) {
      loginError.textContent = error.message;
    }).then(function () {
      submit.disabled = false;
    });
  });

  function loadData() {
    return api("/api/admin/data").then(function (data) {
      state.reviews = data.reviews || [];
      state.config = data.config;
      renderReviews();
      renderHours();
      renderServices();
      showApp();
    });
  }

  api("/api/admin/session").then(function () {
    return loadData();
  }).catch(function (error) {
    if (error.status === 401) showLogin("");
    else showLogin(error.message || "");
  });
})();
