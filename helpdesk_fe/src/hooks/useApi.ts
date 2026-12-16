import useSWR from 'swr'

export function useApi<T>(key: string | null, fetcher: () => Promise<T>) {
  return useSWR<T>(key, fetcher)
}
