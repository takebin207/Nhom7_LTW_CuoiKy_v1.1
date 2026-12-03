import { useCallback, useEffect, useRef, useState } from 'react';

/*
  Goi API khi component mount hoac khi deps thay doi.
  const { data, loading, error, refetch } = useFetch(() => userApi.getAll(params), [params]);
*/
const useFetch = (fetcher, deps = []) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  // luu fetcher moi nhat vao ref de khong phai dua no vao deps
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    let ignore = false; // tranh set state khi request cu tra ve muon

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetcherRef.current();
        if (!ignore) setData(res);
      } catch (err) {
        if (!ignore) setError(err);
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    load();

    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadKey]);

  const refetch = useCallback(() => setReloadKey((k) => k + 1), []);

  return { data, loading, error, refetch, setData };
};

export default useFetch;
