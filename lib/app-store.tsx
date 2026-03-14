"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from "react";
import type { Equipment, PmTask, Project, WorkOrder } from "@/lib/types";

type AppData = {
  projects: Project[];
  equipment: Equipment[];
  pmTasks: PmTask[];
  workOrders: WorkOrder[];
};

type AppStoreValue = AppData & {
  isLoaded: boolean;
  addProject: (project: Omit<Project, "id">) => Project;
  addEquipment: (equipment: Omit<Equipment, "id">) => Equipment;
  addPmTask: (task: PmTask) => void;
  addWorkOrder: (order: WorkOrder) => void;
};

const STORAGE_KEY = "pmcm-app-data";

const initialData: AppData = {
  projects: [],
  equipment: [],
  pmTasks: [],
  workOrders: []
};

const AppStoreContext = createContext<AppStoreValue | undefined>(undefined);

function nextId(prefix: string, currentLength: number) {
  return `${prefix}-${String(currentLength + 1).padStart(3, "0")}`;
}

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => {
    if (typeof window === "undefined") {
      return initialData;
    }

    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return initialData;
    }

    try {
      return JSON.parse(raw) as AppData;
    } catch {
      return initialData;
    }
  });
  const [isLoaded] = useState(true);

  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data, isLoaded]);

  const value = useMemo<AppStoreValue>(
    () => ({
      ...data,
      isLoaded,
      addProject: (project) => {
        const nextProject: Project = {
          id: nextId("PRJ", data.projects.length),
          ...project
        };

        setData((current) => ({
          ...current,
          projects: [...current.projects, nextProject]
        }));

        return nextProject;
      },
      addEquipment: (equipment) => {
        const nextEquipment: Equipment = {
          id: nextId("EQ", data.equipment.length),
          ...equipment
        };

        setData((current) => ({
          ...current,
          equipment: [...current.equipment, nextEquipment]
        }));

        return nextEquipment;
      },
      addPmTask: (task) => {
        setData((current) => ({
          ...current,
          pmTasks: [task, ...current.pmTasks]
        }));
      },
      addWorkOrder: (order) => {
        setData((current) => ({
          ...current,
          workOrders: [order, ...current.workOrders]
        }));
      }
    }),
    [data, isLoaded]
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

export function useAppStore() {
  const context = useContext(AppStoreContext);

  if (!context) {
    throw new Error("useAppStore must be used inside AppStoreProvider");
  }

  return context;
}
