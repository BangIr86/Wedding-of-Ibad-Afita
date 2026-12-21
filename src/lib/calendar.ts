import {
  WEDDING_CONFIG,
  type WeddingConfig,
  type WeddingEventItem,
} from "@/config/wedding";

function formatUtcForCalendar(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  }
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

export function buildGoogleCalendarUrl(
  event: WeddingEventItem,
  config: WeddingConfig = WEDDING_CONFIG
): string {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `${event.title} — ${config.site.coupleShortName}`,
    dates: `${formatUtcForCalendar(event.startIso)}/${formatUtcForCalendar(event.endIso)}`,
    details: `${event.subtitle} pernikahan ${config.couple.groom.fullName} & ${config.couple.bride.fullName}. ${event.notes ?? ""}`.trim(),
    location: `${event.venueName}, ${event.address}`,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildIcsContent(
  event: WeddingEventItem,
  config: WeddingConfig = WEDDING_CONFIG
): string {
  const nowUtc = formatUtcForCalendar(new Date().toISOString());
  const startUtc = formatUtcForCalendar(event.startIso);
  const endUtc = formatUtcForCalendar(event.endIso);
  const summary = escapeIcsText(
    `${event.title} — ${config.site.coupleShortName}`
  );
  const location = escapeIcsText(`${event.venueName}, ${event.address}`);
  const description = escapeIcsText(
    `${event.subtitle} pernikahan ${config.couple.groom.fullName} & ${config.couple.bride.fullName}.\nPeta: ${event.mapsUrl}`
  );

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Wedding Invitation//ID",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${event.id}-wedding@wedding.khoirulibad.web.id`,
    `DTSTAMP:${nowUtc}`,
    `DTSTART:${startUtc}`,
    `DTEND:${endUtc}`,
    `SUMMARY:${summary}`,
    `LOCATION:${location}`,
    `DESCRIPTION:${description}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function downloadEventIcs(
  event: WeddingEventItem,
  config: WeddingConfig = WEDDING_CONFIG
): void {
  const content = buildIcsContent(event, config);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${event.id}-${config.site.coupleShortName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
