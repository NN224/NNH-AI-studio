export const DAYS = [
  { value: "MONDAY", label: "Mon", fullLabel: "Monday" },
  { value: "TUESDAY", label: "Tue", fullLabel: "Tuesday" },
  { value: "WEDNESDAY", label: "Wed", fullLabel: "Wednesday" },
  { value: "THURSDAY", label: "Thu", fullLabel: "Thursday" },
  { value: "FRIDAY", label: "Fri", fullLabel: "Friday" },
  { value: "SATURDAY", label: "Sat", fullLabel: "Saturday" },
  { value: "SUNDAY", label: "Sun", fullLabel: "Sunday" },
];

export const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const hours = Math.floor(i / 2);
  const minutes = i % 2 === 0 ? 0 : 30;
  return {
    value: `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`,
    label: `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`,
  };
});

export const CLOSE_TIME_OPTIONS = [
  ...TIME_OPTIONS,
  { value: "24:00", label: "24:00" },
];

export const TEMPLATES = [
  {
    name: "9-5",
    schedule: {
      MONDAY: { isOpen: true, periods: [{ open: "09:00", close: "17:00" }] },
      TUESDAY: { isOpen: true, periods: [{ open: "09:00", close: "17:00" }] },
      WEDNESDAY: { isOpen: true, periods: [{ open: "09:00", close: "17:00" }] },
      THURSDAY: { isOpen: true, periods: [{ open: "09:00", close: "17:00" }] },
      FRIDAY: { isOpen: true, periods: [{ open: "09:00", close: "17:00" }] },
      SATURDAY: { isOpen: false, periods: [] },
      SUNDAY: { isOpen: false, periods: [] },
    },
  },
  {
    name: "24/7",
    schedule: {
      MONDAY: { isOpen: true, periods: [{ open: "00:00", close: "24:00" }] },
      TUESDAY: { isOpen: true, periods: [{ open: "00:00", close: "24:00" }] },
      WEDNESDAY: { isOpen: true, periods: [{ open: "00:00", close: "24:00" }] },
      THURSDAY: { isOpen: true, periods: [{ open: "00:00", close: "24:00" }] },
      FRIDAY: { isOpen: true, periods: [{ open: "00:00", close: "24:00" }] },
      SATURDAY: { isOpen: true, periods: [{ open: "00:00", close: "24:00" }] },
      SUNDAY: { isOpen: true, periods: [{ open: "00:00", close: "24:00" }] },
    },
  },
];
