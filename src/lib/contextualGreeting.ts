import { PRESENTERS, type PersonaId } from "../types/presenter";

export interface LocalDateContext {
  hour: number;
  day: number;
  month: number; // 1-12
  year: number;
  dayOfWeek: number; // 0 = Sunday .. 6 = Saturday
}

export interface SpecialOccasion {
  title: string;
  spokenLine: string;
}

export interface ContextualGreeting {
  timeGreeting: "Buenos días" | "Buenas tardes" | "Buenas noches";
  occasion: SpecialOccasion | null;
  openingPhrase: string;
  fullText: string;
}

export function getLocalDateContext(date: Date = new Date()): LocalDateContext {
  return {
    hour: date.getHours(),
    day: date.getDate(),
    month: date.getMonth() + 1,
    year: date.getFullYear(),
    dayOfWeek: date.getDay(),
  };
}

export function getTimeGreeting(hour: number): "Buenos días" | "Buenas tardes" | "Buenas noches" {
  if (hour >= 5 && hour < 12) return "Buenos días";
  if (hour >= 12 && hour < 20) return "Buenas tardes";
  return "Buenas noches";
}

// Compute Gregorian Easter Sunday (month 1-12, day 1-31)
function getEasterDate(year: number): { month: number; day: number } {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { month, day };
}

function isNthSundayOfMonth(ctx: LocalDateContext, targetMonth: number, n: number): boolean {
  if (ctx.month !== targetMonth || ctx.dayOfWeek !== 0) return false;
  const weekIndex = Math.floor((ctx.day - 1) / 7) + 1;
  return weekIndex === n;
}

export function getSpecialOccasion(ctx: LocalDateContext): SpecialOccasion | null {
  const key = `${String(ctx.month).padStart(2, "0")}-${String(ctx.day).padStart(2, "0")}`;

  const fixedDates: Record<string, SpecialOccasion> = {
    "01-01": {
      title: "Año Nuevo",
      spokenLine: "¡Muy feliz Año Nuevo! Que sea un año lleno de salud y tranquilidad para vos y tu familia.",
    },
    "01-06": {
      title: "Día de Reyes",
      spokenLine: "¡Feliz Día de Reyes!",
    },
    "02-14": {
      title: "Día del Amor y la Amistad",
      spokenLine: "¡Feliz Día del Amor y la Amistad!",
    },
    "03-08": {
      title: "Día Internacional de la Mujer",
      spokenLine: "En este Día Internacional de la Mujer, te enviamos un cálido saludo.",
    },
    "04-02": {
      title: "Día del Veterano y de los Caídos en Malvinas",
      spokenLine: "En este 2 de abril, acompañamos con respeto el Día del Veterano y de los Caídos en la Guerra de Malvinas.",
    },
    "04-07": {
      title: "Día Mundial de la Salud",
      spokenLine: "Hoy es el Día Mundial de la Salud, una fecha especial para recordar la importancia de cuidarnos.",
    },
    "05-01": {
      title: "Día del Trabajador",
      spokenLine: "¡Feliz Día del Trabajador!",
    },
    "05-25": {
      title: "Revolución de Mayo",
      spokenLine: "¡Feliz 25 de Mayo, Día de la Patria!",
    },
    "06-14": {
      title: "Día Mundial del Donante de Sangre",
      spokenLine: "Hoy es el Día Mundial del Donante de Sangre: donar salva vidas.",
    },
    "06-20": {
      title: "Día de la Bandera",
      spokenLine: "¡Feliz Día de la Bandera!",
    },
    "07-09": {
      title: "Día de la Independencia",
      spokenLine: "¡Feliz Día de la Independencia!",
    },
    "07-20": {
      title: "Día del Amigo",
      spokenLine: "¡Feliz Día del Amigo!",
    },
    "09-21": {
      title: "Día de la Primavera",
      spokenLine: "¡Feliz Día de la Primavera y del Estudiante!",
    },
    "10-12": {
      title: "Día del Respeto a la Diversidad Cultural",
      spokenLine: "Te saludamos en este Día del Respeto a la Diversidad Cultural.",
    },
    "11-20": {
      title: "Día de la Soberanía Nacional",
      spokenLine: "Te saludamos en este Día de la Soberanía Nacional.",
    },
    "12-08": {
      title: "Día de la Inmaculada Concepción",
      spokenLine: "Te deseamos un muy buen día en este 8 de diciembre.",
    },
    "12-24": {
      title: "Nochebuena",
      spokenLine: "¡Muy feliz Nochebuena! Que compartas una hermosa noche en familia.",
    },
    "12-25": {
      title: "Navidad",
      spokenLine: "¡Muy feliz Navidad! Te deseamos paz, salud y un hermoso encuentro junto a quienes querés.",
    },
    "12-31": {
      title: "Fin de Año",
      spokenLine: "¡Muy feliz cierre de año! Que recibas el Año Nuevo con salud y rodeado de tus seres queridos.",
    },
  };

  if (fixedDates[key]) return fixedDates[key];

  // Moveable Easter dates (Viernes Santo & Domingo de Pascua)
  const easter = getEasterDate(ctx.year);
  const easterDate = new Date(ctx.year, easter.month - 1, easter.day);
  const currentDate = new Date(ctx.year, ctx.month - 1, ctx.day);
  const diffDays = Math.round((currentDate.getTime() - easterDate.getTime()) / (24 * 60 * 60 * 1000));

  if (diffDays === 0) {
    return {
      title: "Pascuas",
      spokenLine: "¡Muy felices Pascuas!",
    };
  }
  if (diffDays === -2) {
    return {
      title: "Viernes Santo",
      spokenLine: "Te acompañamos con respeto en este Viernes Santo.",
    };
  }

  // Argentina family holidays (3rd Sundays)
  if (isNthSundayOfMonth(ctx, 6, 3)) {
    return {
      title: "Día del Padre",
      spokenLine: "¡Muy feliz Día del Padre!",
    };
  }
  if (isNthSundayOfMonth(ctx, 8, 3)) {
    return {
      title: "Día de la Niñez",
      spokenLine: "¡Feliz Día de la Niñez!",
    };
  }
  if (isNthSundayOfMonth(ctx, 10, 3)) {
    return {
      title: "Día de la Madre",
      spokenLine: "¡Muy feliz Día de la Madre!",
    };
  }

  return null;
}

export function buildContextualGreeting(
  persona: PersonaId,
  date: Date = new Date()
): ContextualGreeting {
  const ctx = getLocalDateContext(date);
  const timeGreeting = getTimeGreeting(ctx.hour);
  const occasion = getSpecialOccasion(ctx);
  const openingPhrase = occasion
    ? `¡${timeGreeting}! ${occasion.spokenLine}`
    : `¡${timeGreeting}!`;
  const fullText = `${openingPhrase} ${PRESENTERS[persona].greetingText}`;

  return {
    timeGreeting,
    occasion,
    openingPhrase,
    fullText,
  };
}
