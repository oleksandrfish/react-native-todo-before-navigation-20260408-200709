import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface MenuState {
  count: number;
}

const initialState: MenuState = {
  count: 0,
};

export const menuSlice = createSlice({
  name: "menu",
  initialState,
  reducers: {
    setCount: (state, action: PayloadAction<number>) => {
      state.count = action.payload;
    },
    reset: (state) => {
      state.count = 0;
    },
  },
  selectors: {
    selectCount: (state) => state.count,
  },
});

export const { setCount, reset } = menuSlice.actions;
export const { selectCount } = menuSlice.selectors;

export default menuSlice.reducer;
