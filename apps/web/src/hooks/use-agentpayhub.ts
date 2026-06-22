"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { TaskStatus } from "@/types";

/** Polling interval used for live views (ms). */
const LIVE = 3000;

/** A task is "live" while the workflow is still running. */
function isLive(status?: TaskStatus): boolean {
  return Boolean(status && status !== "COMPLETED" && status !== "FAILED");
}

export function useStats() {
  return useQuery({
    queryKey: ["stats"],
    queryFn: api.stats,
    refetchInterval: LIVE,
  });
}

export function useActivity() {
  return useQuery({
    queryKey: ["activity"],
    queryFn: api.activity,
    refetchInterval: LIVE,
  });
}

export function useTasks() {
  return useQuery({
    queryKey: ["tasks"],
    queryFn: api.listTasks,
    refetchInterval: LIVE,
  });
}

export function useTask(id: string) {
  return useQuery({
    queryKey: ["task", id],
    queryFn: () => api.getTask(id),
    refetchInterval: (query) =>
      isLive(query.state.data?.status) ? LIVE : false,
  });
}

export function useAgents(params?: { role?: string; skill?: string }) {
  return useQuery({
    queryKey: ["agents", params],
    queryFn: () => api.listAgents(params),
    refetchInterval: 8000,
  });
}

export function useAgent(id: string) {
  return useQuery({
    queryKey: ["agent", id],
    queryFn: () => api.getAgent(id),
  });
}

export function usePayments() {
  return useQuery({
    queryKey: ["payments"],
    queryFn: api.listPayments,
    refetchInterval: LIVE,
  });
}

export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.createTask,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
      qc.invalidateQueries({ queryKey: ["activity"] });
    },
  });
}
