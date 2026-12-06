/** React Query options for BX Wealth. */

import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  approveBxWealthDataset,
  decideBxWealthSubject,
  fetchBxWealthDataset,
  fetchBxWealthDatasets,
  fetchBxWealthDocuments,
  fetchBxWealthHierarchy,
  fetchBxWealthMigrations,
  fetchBxWealthPortfolio,
  fetchBxWealthRun,
  fetchBxWealthStatus,
  fetchBxWealthTax,
  startBxWealthImport,
  startBxWealthOrganize,
} from "../api/bxWealth";
import { queryKeys } from "./keys";

/** Cache options for the BX Wealth status read. */
export function bxWealthStatusQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.bxWealth.status(),
    queryFn: ({ signal }) => fetchBxWealthStatus(signal),
    staleTime: 15_000,
    gcTime: 300_000,
  });
}

/** Reads the BX Wealth status through the shared cache. */
export function useBxWealthStatusQuery() {
  return useQuery(bxWealthStatusQueryOptions());
}

/** Reads the portfolio hierarchy. */
export function useBxWealthHierarchyQuery() {
  return useQuery({
    queryKey: queryKeys.bxWealth.hierarchy(),
    queryFn: ({ signal }) => fetchBxWealthHierarchy(signal),
    staleTime: 15_000,
  });
}

/** Reads one portfolio. */
export function useBxWealthPortfolioQuery(portfolioId: string | null) {
  return useQuery({
    queryKey: queryKeys.bxWealth.portfolio(portfolioId ?? "none"),
    queryFn: ({ signal }) =>
      fetchBxWealthPortfolio(portfolioId as string, signal),
    enabled: Boolean(portfolioId),
    staleTime: 15_000,
  });
}

/** Reads the document index. */
export function useBxWealthDocumentsQuery() {
  return useQuery({
    queryKey: queryKeys.bxWealth.documents(),
    queryFn: ({ signal }) => fetchBxWealthDocuments(signal),
    staleTime: 30_000,
  });
}

/** Reads tax records. */
export function useBxWealthTaxQuery() {
  return useQuery({
    queryKey: queryKeys.bxWealth.tax(),
    queryFn: ({ signal }) => fetchBxWealthTax(signal),
    staleTime: 30_000,
  });
}

/** Reads staged datasets. */
export function useBxWealthDatasetsQuery() {
  return useQuery({
    queryKey: queryKeys.bxWealth.datasets(),
    queryFn: ({ signal }) => fetchBxWealthDatasets(signal),
    staleTime: 5_000,
  });
}

/** Reads one staged dataset. */
export function useBxWealthDatasetQuery(datasetId: string | null) {
  return useQuery({
    queryKey: queryKeys.bxWealth.dataset(datasetId ?? "none"),
    queryFn: ({ signal }) => fetchBxWealthDataset(datasetId as string, signal),
    enabled: Boolean(datasetId),
    staleTime: 5_000,
  });
}

/** Polls one import run. */
export function useBxWealthRunQuery(runId: string | null) {
  return useQuery({
    queryKey: queryKeys.bxWealth.run(runId ?? "none"),
    queryFn: ({ signal }) => fetchBxWealthRun(runId as string, signal),
    enabled: Boolean(runId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "running" ? 1_500 : false;
    },
  });
}

/** Reads migration sets. */
export function useBxWealthMigrationsQuery() {
  return useQuery({
    queryKey: queryKeys.bxWealth.migrations(),
    queryFn: ({ signal }) => fetchBxWealthMigrations(signal),
    staleTime: 15_000,
  });
}

/** Starts a corpus organization run. */
export function useStartBxWealthOrganizeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (mode: "dry_run" | "apply") => startBxWealthOrganize(mode),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.bxWealth.status(),
      });
    },
  });
}

/** Starts an import and invalidates dataset/status caches. */
export function useStartBxWealthImportMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (corpusRoot?: string) => startBxWealthImport(corpusRoot),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.bxWealth.datasets(),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.bxWealth.status(),
      });
    },
  });
}

/** Approves a dataset and invalidates its caches. */
export function useApproveBxWealthDatasetMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datasetId: string) => approveBxWealthDataset(datasetId),
    onSuccess: (_result, datasetId) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.bxWealth.dataset(datasetId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.bxWealth.datasets(),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.bxWealth.status(),
      });
    },
  });
}

/** Records a review decision. */
export function useDecideBxWealthSubjectMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: {
      datasetId: string;
      subject_type: string;
      subject_key: string;
      decision: "approve" | "exclude" | "defer";
      reason: string;
    }) =>
      decideBxWealthSubject(request.datasetId, {
        subject_type: request.subject_type,
        subject_key: request.subject_key,
        decision: request.decision,
        reason: request.reason,
      }),
    onSuccess: (_result, request) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.bxWealth.dataset(request.datasetId),
      });
    },
  });
}
