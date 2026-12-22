import { create } from 'zustand';

import { SAMPLE_REPORTS } from '@/data/sampleReports';
import type { Report, ReportCategory } from '@/types/report';

export interface NewReportInput {
  title: string;
  category: ReportCategory;
  description: string;
  latitude: number;
  longitude: number;
}

interface ReportState {
  reports: Report[];
  selectedCategory: ReportCategory | null;
  searchQuery: string;

  addReport: (input: NewReportInput) => Report;
  setSelectedCategory: (category: ReportCategory | null) => void;
  setSearchQuery: (query: string) => void;
}

export const useReportStore = create<ReportState>()((set) => ({
  reports: SAMPLE_REPORTS,
  selectedCategory: null,
  searchQuery: '',

  addReport: (input) => {
    const created: Report = {
      id: `user-${Date.now()}`,
      title: input.title.trim(),
      category: input.category,
      description: input.description.trim(),
      latitude: input.latitude,
      longitude: input.longitude,
      reportedAt: new Date().toISOString(),
      isSample: false,
    };
    set((state) => ({ reports: [created, ...state.reports] }));
    return created;
  },

  setSelectedCategory: (selectedCategory) => set({ selectedCategory }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
}));
