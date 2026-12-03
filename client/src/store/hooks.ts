import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from './index';

// dung 2 hook nay thay cho useDispatch/useSelector de co kieu san
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
