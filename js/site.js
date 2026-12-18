(function () {
  var FX = { sparkle: 1, sweep: 1, shimmer: 1, pulse: 1, scan: 1, guard: 1, glow: 1, lift: 1 };
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function monthYear(iso) {
    var date = new Date(iso);
    if (isNaN(date.getTime())) return "";
    try {
      var parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Toronto",
        month: "numeric",
        year: "numeric"
      }).formatToParts(date);
      var month = 1;
      var year = "";
      parts.forEach(function (part) {
        if (part.type === "month") month = Number(part.value);
        if (part.type === "year") year = part.value;
      });
      if (!MONTHS[month - 1] || !year) return "";
      return MONTHS[month - 1] + " " + year;
    } catch (error) {
      return MONTHS[date.getMonth()] + " " + date.getFullYear();
    }
  }

  function homeServices(list) {
    return (Array.isArray(list) ? list : []).filter(function (service) {
      return service && service.active !== false && service.soft !== true && typeof service.id === "string" && typeof service.name === "string";
    });
  }

  function servicesMatch(list) {
    var grid = document.querySelector(".svc-grid");
    if (!grid) return true;
    var cards = grid.querySelectorAll(":scope > .svc");
    var home = homeServices(list);
    if (cards.length !== home.length) return false;
    for (var i = 0; i < home.length; i += 1) {
      var card = cards[i];
      var title = card.querySelector("h3");
      var copy = card.querySelector(".svc-copy > p");
      if (!title || !copy) return false;
      if ((card.getAttribute("data-id") || "") !== home[i].id) return false;
      if (title.textContent !== home[i].name) return false;
      if (copy.textContent !== (home[i].description || "")) return false;
    }
    return true;
  }

  function safeImage(src) {
    return typeof src === "string" && /^\/img\/[a-z0-9-]+\.webp$/.test(src);
  }

  function renderServices(list) {
    var grid = document.querySelector(".svc-grid");
    if (!grid) return;
    var home = homeServices(list);
    var next = document.createDocumentFragment();
    home.forEach(function (service, index) {
      var article = el("article", "svc is-in");
      article.setAttribute("data-id", service.id);
      article.style.setProperty("--i", String(index % 4));
      if (service.fx && FX[service.fx]) article.setAttribute("data-fx", service.fx);
      if (safeImage(service.image)) {
        var img = document.createElement("img");
        img.src = service.image;
        img.alt = "";
        if (Number.isInteger(service.width) && service.width > 0) img.width = service.width;
        if (Number.isInteger(service.height) && service.height > 0) img.height = service.height;
        article.appendChild(img);
      } else {
        var iconWrap = el("div", "svc-icon");
        iconWrap.appendChild(window.SehmbiIcons ? window.SehmbiIcons.create(service.icon) : el("span"));
        article.appendChild(iconWrap);
      }
      var copy = el("div", "svc-copy");
      copy.append(el("h3", null, service.name), el("p", null, service.description || ""));
      var button = el("button", "book-this", "Book this");
      button.type = "button";
      button.setAttribute("data-book-service", service.id);
      copy.appendChild(button);
      article.appendChild(copy);
      next.appendChild(article);
    });
    grid.replaceChildren(next);
  }

  function starRow(rating) {
    var row = el("p", "review-stars");
    row.setAttribute("aria-label", rating + " out of 5 stars");
    for (var i = 1; i <= 5; i += 1) {
      var mark = el("span", i <= rating ? "is-on" : "is-off");
      mark.appendChild(window.SehmbiIcons ? window.SehmbiIcons.create("star") : el("span", null, i <= rating ? "*" : ""));
      row.appendChild(mark);
    }
    return row;
  }

  function renderReviews(list) {
    var section = document.getElementById("patient-reviews");
    var grid = section && section.querySelector("[data-reviews]");
    if (!section || !grid) return;
    var reviews = (Array.isArray(list) ? list : []).filter(function (review) {
      return review && typeof review.name === "string" && typeof review.comment === "string" && Number.isInteger(review.rating) && review.rating >= 1 && review.rating <= 5;
    });
    if (!reviews.length) {
      section.hidden = true;
      grid.replaceChildren();
      return;
    }
    var next = document.createDocumentFragment();
    reviews.forEach(function (review) {
      var card = el("article", "review-card");
      var quote = document.createElement("blockquote");
      quote.textContent = review.comment;
      var meta = el("p", "review-meta");
      meta.append(el("strong", null, review.name), el("span", null, monthYear(review.createdAt)));
      card.append(starRow(review.rating), quote, meta);
      next.appendChild(card);
    });
    grid.replaceChildren(next);
    section.hidden = false;
  }

  var grid = document.querySelector(".svc-grid");
  var section = document.getElementById("patient-reviews");
  if (!grid && !section) return;

  fetch("/api/public/site-data", {
    headers: { Accept: "application/json" },
    cache: "no-store"
  }).then(function (res) {
    return res.ok ? res.json() : null;
  }).then(function (data) {
    if (!data || typeof data !== "object") return;
    try {
      if (Array.isArray(data.services) && !servicesMatch(data.services)) renderServices(data.services);
    } catch (error) { /* Keep the built-in service tiles. */ }
    try { renderReviews(data.reviews || []); } catch (error) { /* Leave the reviews section hidden. */ }
  }).catch(function () {});
})();
