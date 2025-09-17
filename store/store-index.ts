import { mmkvStorage } from "@/mmkv/mmkvStorage"; // move import above usage
import { combineReducers, configureStore } from "@reduxjs/toolkit";
import { TypedUseSelectorHook, useDispatch, useSelector } from "react-redux";
import { PersistConfig, persistReducer, persistStore } from "redux-persist";

// Slices
import gameSlice from "./slices/gameSlice";
import userSlice from "./slices/userSlice";

import type { RootState } from "@/types";

// Root reducer
const rootReducer = combineReducers({
  user: userSlice.reducer,
  game: gameSlice.reducer,
});

// Persist configuration
const persistConfig: PersistConfig<ReturnType<typeof rootReducer>> = {
  key: "root",
  storage: mmkvStorage,
  whitelist: [
    "user",
    // "settings"
  ], // Only persist user data and settings
  blacklist: [
    // "auth",
    "game",
    // "ads"
  ], // Don't persist auth state and temporary game state
};

// Persisted reducer
const persistedReducer = persistReducer(persistConfig, rootReducer);

// Configure store with properly typed middleware (includes thunk types)
export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      thunk: {
        extraArgument: undefined,
      },
      serializableCheck: {
        ignoredActions: ["persist/PERSIST", "persist/REHYDRATE"],
        ignoredPaths: ["auth.user.createdAt", "auth.user.lastLoginAt"],
      },
    }),
  devTools: process.env.NODE_ENV !== "production",
});

// Persistor
export const persistor = persistStore(store);

// Typed store types
export type AppDispatch = typeof store.dispatch;
export type { RootState };

// Typed hooks (export from here and import across app)
export const useAppDispatch: () => AppDispatch = useDispatch;
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
