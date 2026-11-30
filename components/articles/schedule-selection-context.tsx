'use client';

import { createContext, useContext, useState } from 'react';

type ScheduleSelection = {
  selectedDay: string | null;
  setSelectedDay: (day: string | null) => void;
};

const ScheduleSelectionContext = createContext<ScheduleSelection | null>(null);

export function ScheduleSelectionProvider({ children }: { children: React.ReactNode }) {
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  return <ScheduleSelectionContext.Provider value={{ selectedDay, setSelectedDay }}>{children}</ScheduleSelectionContext.Provider>;
}

export function useScheduleSelection() {
  return useContext(ScheduleSelectionContext);
}
