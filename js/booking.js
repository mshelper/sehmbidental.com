/* Preview calendar only. Times are sample data and are not connected to the clinic. */
(function () {
  var WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var WEEK_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var TIMES = ['9:00 am', '10:30 am', '12:00 pm', '1:30 pm', '3:30 pm', '5:00 pm', '6:30 pm'];
  var BLOCKED = [
    [0, 1, 5],
    [3],
    [2, 6],
    [0, 4],
    [1, 2, 5],
    [6]
  ];

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function addDays(date, count) {
    var next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    next.setDate(next.getDate() + count);
    return next;
  }

  function monthLabel(days) {
    var first = MONTH[days[0].getMonth()] + ' ' + days[0].getFullYear();
    var last = days[days.length - 1];
    if (last.getMonth() === days[0].getMonth() && last.getFullYear() === days[0].getFullYear()) {
      return first;
    }
    return first + ' and ' + MONTH[last.getMonth()] + ' ' + last.getFullYear();
  }

  function render(root) {
    var today = startOfDay(new Date());
    var days = [];
    var i;
    for (i = 0; i < 6; i += 1) days.push(addDays(today, i));

    var selectedDay = 0;
    var selectedTime = '';

    root.innerHTML = '';
    var widget = document.createElement('div');
    widget.className = 'bk';

    var kicker = document.createElement('p');
    kicker.className = 'bk-kicker';
    kicker.textContent = 'Preview only';

    var month = document.createElement('p');
    month.className = 'bk-month';
    month.textContent = monthLabel(days);

    var dates = document.createElement('div');
    dates.className = 'bk-dates';
    dates.setAttribute('role', 'tablist');
    dates.setAttribute('aria-label', 'Preview days');

    var times = document.createElement('div');
    times.className = 'bk-times';

    var summary = document.createElement('p');
    summary.className = 'bk-summary';
    summary.setAttribute('aria-live', 'polite');

    function paintSummary() {
      if (!selectedTime) {
        summary.textContent = 'Pick a preview time, or call 437-331-3532. This does not book a visit.';
        return;
      }
      var day = days[selectedDay];
      summary.textContent = 'Preview hold for ' + WEEK[day.getDay()] + ' ' + day.getDate() + ' ' + MONTH[day.getMonth()] + ' at ' + selectedTime + '. Call 437-331-3532 to book. Nothing is sent from this page.';
    }

    function paintTimes() {
      times.innerHTML = '';
      var day = days[selectedDay];
      times.setAttribute('aria-label', 'Preview times for ' + WEEK[day.getDay()] + ' ' + day.getDate() + ' ' + MONTH[day.getMonth()]);
      var blocked = BLOCKED[selectedDay] || [];
      TIMES.forEach(function (time, index) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'bk-slot';
        button.textContent = time;
        var off = blocked.indexOf(index) !== -1;
        if (off) {
          button.disabled = true;
          button.classList.add('is-off');
          button.setAttribute('aria-label', time + ', unavailable');
        } else {
          var on = selectedTime === time;
          button.setAttribute('aria-pressed', on ? 'true' : 'false');
          if (on) button.classList.add('is-on');
          button.addEventListener('click', function () {
            selectedTime = time;
            paintTimes();
            paintSummary();
          });
        }
        times.appendChild(button);
      });
    }

    function paintDates() {
      dates.innerHTML = '';
      days.forEach(function (day, index) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'bk-date';
        button.setAttribute('role', 'tab');
        button.setAttribute('aria-selected', index === selectedDay ? 'true' : 'false');
        if (index === selectedDay) button.classList.add('is-on');
        var name = document.createElement('span');
        name.className = 'bk-dow';
        name.textContent = WEEK_SHORT[day.getDay()];
        var num = document.createElement('span');
        num.className = 'bk-num';
        num.textContent = String(day.getDate());
        button.appendChild(name);
        button.appendChild(num);
        button.addEventListener('click', function () {
          selectedDay = index;
          selectedTime = '';
          paintDates();
          paintTimes();
          paintSummary();
        });
        dates.appendChild(button);
      });
    }

    paintDates();
    paintTimes();
    paintSummary();
    widget.appendChild(kicker);
    widget.appendChild(month);
    widget.appendChild(dates);
    widget.appendChild(times);
    widget.appendChild(summary);
    root.appendChild(widget);
  }

  document.querySelectorAll('[data-booking]').forEach(render);
})();
