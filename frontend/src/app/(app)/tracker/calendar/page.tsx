"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import type { CalendarEvent } from "@/types";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newEvent, setNewEvent] = useState({ title: "", event_date: "", event_type: "reminder" as string });

  useEffect(() => {
    loadEvents();
  }, [currentDate]);

  const loadEvents = async () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const start = new Date(year, month, 1).toISOString();
    const end = new Date(year, month + 1, 0).toISOString();
    try {
      const res = await api.tracker.getEvents(start, end);
      setEvents(res.events);
    } catch {
      setEvents(getDemoEvents());
    }
  };

  const getDaysInMonth = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const days: { day: number; isCurrentMonth: boolean; date: Date }[] = [];

    // Previous month days
    for (let i = firstDay - 1; i >= 0; i--) {
      days.push({
        day: daysInPrevMonth - i,
        isCurrentMonth: false,
        date: new Date(year, month - 1, daysInPrevMonth - i),
      });
    }

    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({
        day: i,
        isCurrentMonth: true,
        date: new Date(year, month, i),
      });
    }

    // Next month days
    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      days.push({
        day: i,
        isCurrentMonth: false,
        date: new Date(year, month + 1, i),
      });
    }

    return days;
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const getEventsForDay = (date: Date) => {
    return events.filter((e) => {
      const eventDate = new Date(e.event_date);
      return (
        eventDate.getDate() === date.getDate() &&
        eventDate.getMonth() === date.getMonth() &&
        eventDate.getFullYear() === date.getFullYear()
      );
    });
  };

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };
  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const handleAddEvent = async () => {
    if (!newEvent.title || !newEvent.event_date) return;
    try {
      await api.tracker.createEvent({
        title: newEvent.title,
        event_date: new Date(newEvent.event_date).toISOString(),
        event_type: newEvent.event_type,
      });
      loadEvents();
    } catch {
      // Add locally for demo
      setEvents((prev) => [
        ...prev,
        {
          id: `demo-${Date.now()}`,
          user_id: "demo",
          title: newEvent.title,
          event_date: new Date(newEvent.event_date).toISOString(),
          event_type: newEvent.event_type as CalendarEvent["event_type"],
          created_at: new Date().toISOString(),
        },
      ]);
    }
    setNewEvent({ title: "", event_date: "", event_type: "reminder" });
    setShowAdd(false);
  };

  const days = getDaysInMonth();

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="page-header__title">📅 Calendar</h1>
            <p className="page-header__subtitle">Track deadlines, interviews, and goals</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
            + Add Event
          </button>
        </div>
      </div>

      {/* Add Event Modal */}
      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <h3 className="modal__title">Add Event</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowAdd(false)}>✕</button>
            </div>
            <div className="flex flex-col gap-4">
              <input
                className="input"
                placeholder="Event title"
                value={newEvent.title}
                onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
              />
              <input
                className="input"
                type="date"
                value={newEvent.event_date}
                onChange={(e) => setNewEvent({ ...newEvent, event_date: e.target.value })}
              />
              <select
                className="input"
                value={newEvent.event_type}
                onChange={(e) => setNewEvent({ ...newEvent, event_type: e.target.value })}
              >
                <option value="deadline">🔴 Deadline</option>
                <option value="interview">🔵 Interview</option>
                <option value="goal">🟢 Goal</option>
                <option value="reminder">⚪ Reminder</option>
              </select>
              <button className="btn btn-primary" onClick={handleAddEvent}>
                Add Event
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Calendar */}
      <div className="calendar">
        <div className="calendar__header">
          <button className="btn btn-ghost" onClick={prevMonth}>← Prev</button>
          <h2 className="text-h2">
            {MONTHS[currentDate.getMonth()]} {currentDate.getFullYear()}
          </h2>
          <button className="btn btn-ghost" onClick={nextMonth}>Next →</button>
        </div>

        <div className="calendar__grid">
          {DAYS.map((day) => (
            <div key={day} className="calendar__day-header">{day}</div>
          ))}
          {days.map((d, i) => {
            const dayEvents = getEventsForDay(d.date);
            return (
              <div
                key={i}
                className={`calendar__day ${
                  isToday(d.date) ? "calendar__day--today" : ""
                } ${!d.isCurrentMonth ? "calendar__day--other-month" : ""}`}
              >
                <div className="calendar__day-number">
                  {isToday(d.date) ? (
                    <span>{d.day}</span>
                  ) : (
                    d.day
                  )}
                </div>
                {dayEvents.slice(0, 2).map((event) => (
                  <div
                    key={event.id}
                    className={`calendar__event calendar__event--${event.event_type}`}
                    title={event.title}
                  >
                    {event.title}
                  </div>
                ))}
                {dayEvents.length > 2 && (
                  <div className="text-small text-muted" style={{ paddingLeft: "var(--space-2)" }}>
                    +{dayEvents.length - 2} more
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function getDemoEvents(): CalendarEvent[] {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  return [
    { id: "e1", user_id: "demo", title: "TechCorp deadline", event_date: new Date(y, m, 10).toISOString(), event_type: "deadline", created_at: now.toISOString() },
    { id: "e2", user_id: "demo", title: "Pathao interview", event_date: new Date(y, m, 15).toISOString(), event_type: "interview", created_at: now.toISOString() },
    { id: "e3", user_id: "demo", title: "Finish DSA course", event_date: new Date(y, m, 20).toISOString(), event_type: "goal", created_at: now.toISOString() },
    { id: "e4", user_id: "demo", title: "Update CV", event_date: new Date(y, m, now.getDate() + 2).toISOString(), event_type: "reminder", created_at: now.toISOString() },
    { id: "e5", user_id: "demo", title: "DataDriven deadline", event_date: new Date(y, m, 25).toISOString(), event_type: "deadline", created_at: now.toISOString() },
  ];
}
