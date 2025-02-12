import { createSlice } from "@reduxjs/toolkit";

interface AuthI { 
    isLoggedIn : boolean
}

const initialState : AuthI = { 
    isLoggedIn : false
}

const authSlice = createSlice({
    name : 'auth',
    initialState : initialState,
    reducers : {},
 })

 export const { } = authSlice.actions;

export default authSlice.reducer;