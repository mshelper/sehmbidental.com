export function defaultServices() {
  return [
    {
      id: "cleaning",
      name: "Cleaning",
      description: "Scaling to remove plaque and tartar.",
      icon: "spark",
      image: "/img/tooth-cleaning.webp",
      fx: "sparkle",
      width: 315,
      height: 330,
      active: true,
      soft: false
    },
    {
      id: "polish",
      name: "Polish",
      description: "A smooth, shiny finish for your teeth.",
      icon: "sparkle",
      image: "/img/tooth-polish.webp",
      fx: "sweep",
      width: 420,
      height: 394,
      active: true,
      soft: false
    },
    {
      id: "fluoride",
      name: "Fluoride",
      description: "A protective coat to keep teeth strong.",
      icon: "drop",
      image: "/img/tooth-fluoride.webp",
      fx: "shimmer",
      width: 245,
      height: 330,
      active: true,
      soft: false
    },
    {
      id: "gum",
      name: "Gum check",
      description: "We measure and check the health of your gums.",
      icon: "heart",
      image: "/img/tooth-gum.webp",
      fx: "pulse",
      width: 315,
      height: 315,
      active: true,
      soft: false
    },
    {
      id: "screening",
      name: "Oral cancer screening",
      description: "A careful look, every visit.",
      icon: "search",
      image: "/img/tooth-screening.webp",
      fx: "scan",
      width: 320,
      height: 300,
      active: true,
      soft: false
    },
    {
      id: "night",
      name: "Night guards",
      description: "Custom fit to protect teeth from grinding.",
      icon: "moon",
      image: "/img/tooth-night.webp",
      fx: "guard",
      width: 280,
      height: 315,
      active: true,
      soft: false
    },
    {
      id: "whitening",
      name: "Whitening",
      description: "A brighter smile, done safely.",
      icon: "sun",
      image: "/img/tooth-whitening.webp",
      fx: "glow",
      width: 305,
      height: 330,
      active: true,
      soft: false
    },
    {
      id: "dentist",
      name: "Dentist on site",
      description: "Exams, x-rays and treatment plans.",
      icon: "tooth",
      image: "/img/tooth-dentist.webp",
      fx: "lift",
      width: 402,
      height: 440,
      active: true,
      soft: false
    },
    {
      id: "checkup",
      name: "Not sure, checkup",
      description: "A general visit if you are not sure what you need.",
      icon: "chat",
      image: "",
      fx: "",
      width: 0,
      height: 0,
      active: true,
      soft: true
    }
  ];
}

export function defaultSchedule() {
  return {
    sun: { open: false, start: "10:00", end: "18:30" },
    mon: { open: true, start: "10:00", end: "18:30" },
    tue: { open: true, start: "10:00", end: "18:30" },
    wed: { open: true, start: "10:00", end: "18:30" },
    thu: { open: false, start: "10:00", end: "18:30" },
    fri: { open: true, start: "10:00", end: "13:30" },
    sat: { open: true, start: "10:00", end: "18:30" }
  };
}

export function defaultConfig() {
  return {
    schedule: defaultSchedule(),
    blockedDates: [],
    services: defaultServices()
  };
}
