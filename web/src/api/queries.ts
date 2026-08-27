import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import type { ClassItem } from '../types'

export const qk = {
  config: ['config'] as const,
  classes: ['classes'] as const,
  notifications: ['notifications'] as const,
}

/** 키 존재 여부와 모델명은 서버 재시작 없이는 바뀌지 않는다. */
export const useConfig = () =>
  useQuery({
    queryKey: qk.config,
    queryFn: api.getConfig,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })

export const useClasses = () => useQuery({ queryKey: qk.classes, queryFn: api.listClasses })

export const useNotifications = () =>
  useQuery({ queryKey: qk.notifications, queryFn: api.listNotifications })

/**
 * 발행. 서버가 클래스 저장과 알림 생성을 한 번에 처리하므로 호출은 하나다.
 * Streamlit 은 매 rerun 마다 두 파일을 다시 읽어서 탭 사이 반영이 공짜였다 —
 * React 에서는 이 무효화가 그 역할을 대신한다.
 */
export function usePublishClass() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (cls: Omit<ClassItem, 'id'>) => api.createClass(cls),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: qk.classes })
      qc.invalidateQueries({ queryKey: qk.notifications })
    },
  })
}

export function useApplyToClass() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.applyToClass(id),
    onSettled: () => qc.invalidateQueries({ queryKey: qk.notifications }),
  })
}

export function useClearNotifications() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.clearNotifications,
    onSettled: () => qc.invalidateQueries({ queryKey: qk.notifications }),
  })
}
