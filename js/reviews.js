(function () {
  var form = document.getElementById("review-form");
  if (!form || !window.SehmbiIcons) return;
  var nameInput = document.getElementById("review-name");
  var comment = document.getElementById("review-comment");
  var counter = document.getElementById("review-count");
  var error = document.getElementById("review-error");
  var thanks = document.getElementById("review-thanks");
  var honeypot = form.querySelector("[name=website]");
  var stars = Array.prototype.slice.call(form.querySelectorAll("[data-star]"));
  var picker = form.querySelector(".star-pick");
  var rating = 0;
  var sending = false;

  stars.forEach(function (button) {
    button.appendChild(window.SehmbiIcons.create("star"));
    button.addEventListener("click", function () {
      setRating(Number(button.getAttribute("data-star")));
    });
    button.addEventListener("pointerenter", function (event) {
      if (event.pointerType && event.pointerType !== "mouse") return;
      paintStars(Number(button.getAttribute("data-star")), true);
    });
    button.addEventListener("keydown", function (event) {
      var index = stars.indexOf(button);
      var next = index;
      if (event.key === "ArrowRight" || event.key === "ArrowUp") next = (index + 1) % stars.length;
      else if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = (index + stars.length - 1) % stars.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = stars.length - 1;
      else return;
      event.preventDefault();
      setRating(next + 1);
      stars[next].focus();
    });
  });

  if (picker) {
    picker.addEventListener("pointerleave", function () {
      paintStars(rating, false);
    });
  }

  function paintStars(value, previewing) {
    stars.forEach(function (button, index) {
      var lit = index < value;
      button.classList.toggle("is-on", !previewing && lit);
      button.classList.toggle("is-preview", previewing && lit);
    });
  }

  function setRating(value) {
    rating = value;
    paintStars(rating, false);
    stars.forEach(function (button, index) {
      var on = index + 1 === value;
      button.setAttribute("aria-checked", on ? "true" : "false");
      button.tabIndex = on || (value === 0 && index === 0) ? 0 : -1;
    });
  }

  function setError(message) {
    error.textContent = message || "";
  }

  function updateCount() {
    var length = comment.value.length;
    counter.textContent = length + " / 800";
    counter.classList.toggle("is-low", length > 760);
  }

  comment.addEventListener("input", updateCount);
  updateCount();
  setRating(0);

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (sending) return;
    var patient = nameInput.value.trim();
    var note = comment.value.trim();
    if (patient.length < 1 || patient.length > 80) {
      setError("Enter your name, up to 80 characters.");
      nameInput.focus();
      return;
    }
    if (rating < 1 || rating > 5) {
      setError("Choose a star rating.");
      stars[0].focus();
      return;
    }
    if (note.length < 5 || note.length > 800) {
      setError("Write a short comment, at least 5 characters.");
      comment.focus();
      return;
    }
    sending = true;
    setError("");
    var submit = form.querySelector("[type=submit]");
    submit.disabled = true;
    fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        name: patient,
        rating: rating,
        comment: note,
        website: honeypot ? honeypot.value : ""
      })
    }).then(function (res) {
      if (res.ok) return null;
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (res.status === 503) throw new Error("We could not save your review just now. Please call or text the clinic.");
        throw new Error(data && typeof data.error === "string" ? data.error : "We could not send your review. Please try again.");
      });
    }).then(function () {
      form.hidden = true;
      thanks.hidden = false;
    }).catch(function (err) {
      sending = false;
      submit.disabled = false;
      setError(err && err.message ? err.message : "We could not send your review. Please try again.");
    });
  });
})();
