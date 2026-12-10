/** React Query hooks for the document-import platform. */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  approveAllImportRecords,
  commitImport,
  createImportSession,
  decideImportSubject,
  discardImport,
  downloadImportFile,
  fetchImportAdapters,
  fetchImportPreview,
  fetchImportSessions,
  scanWatchedFolder,
  updateImportSource,
  uploadImportFiles,
} from "../api/imports";
import { queryKeys } from "./keys";

export function useImportAdaptersQuery() {
  return useQuery({
    queryKey: queryKeys.imports.adapters(),
    queryFn: () => fetchImportAdapters(),
    staleTime: 60_000,
  });
}

export function useImportSessionsQuery() {
  return useQuery({
    queryKey: queryKeys.imports.sessions(),
    queryFn: () => fetchImportSessions(),
    staleTime: 5_000,
  });
}

export function useImportPreviewQuery(sessionId: string | null) {
  return useQuery({
    queryKey: queryKeys.imports.preview(sessionId ?? "none"),
    queryFn: () => fetchImportPreview(sessionId as string),
    enabled: Boolean(sessionId),
    staleTime: 3_000,
  });
}

function useInvalidateImports() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({
      queryKey: queryKeys.imports.sessions(),
    });
  };
}

export function useCreateImportSessionMutation() {
  const invalidate = useInvalidateImports();
  return useMutation({
    mutationFn: (adapterId?: string) =>
      createImportSession("upload", adapterId),
    onSuccess: invalidate,
  });
}

export function useUploadImportFilesMutation() {
  const invalidate = useInvalidateImports();
  return useMutation({
    mutationFn: (input: { sessionId: string; files: File[] }) =>
      uploadImportFiles(input.sessionId, input.files),
    onSuccess: invalidate,
  });
}

export function useDecideImportSubjectMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      sessionId: string;
      subjectType: "record" | "document";
      subjectId: string;
      decision: "approve" | "exclude" | "defer";
      reason: string;
    }) =>
      decideImportSubject(
        input.sessionId,
        input.subjectType,
        input.subjectId,
        input.decision,
        input.reason,
      ),
    onSuccess: (_result, input) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.imports.preview(input.sessionId),
      });
    },
  });
}

export function useDownloadImportFileMutation() {
  return useMutation({
    mutationFn: (input: { sessionId: string; fileId: string }) =>
      downloadImportFile(input.sessionId, input.fileId),
  });
}

export function useApproveAllImportRecordsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sessionId: string) => approveAllImportRecords(sessionId),
    onSuccess: (_result, sessionId) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.imports.preview(sessionId),
      });
    },
  });
}

export function useCommitImportMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sessionId: string) => commitImport(sessionId),
    onSuccess: (_result, sessionId) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.imports.preview(sessionId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.imports.sessions(),
      });
    },
  });
}

export function useDiscardImportMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sessionId: string) => discardImport(sessionId),
    onSuccess: (_result, sessionId) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.imports.preview(sessionId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.imports.sessions(),
      });
    },
  });
}

export function useUpdateImportSourceMutation() {
  return useMutation({
    mutationFn: (path: string | null) => updateImportSource(path),
  });
}

export function useScanWatchedFolderMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => scanWatchedFolder(),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.imports.sessions(),
      });
    },
  });
}
