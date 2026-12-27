 "use client";
import { createContext, useContext, useEffect, useState } from "react";
const ThemeContext = createContext({theme:"system",setTheme:()=>{}});
export function ThemeProvider({children}) {
  const [theme,setTheme] = useState("system");
  useEffect(()=>{const saved=localStorage.getItem("vyro-theme")||"system";setTheme(saved)},[]);
  useEffect(()=>{if(typeof window==="undefined")return;localStorage.setItem("vyro-theme",theme);const dark=theme==="dark"||(theme==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=dark?"dark":"light"},[theme]);
  return <ThemeContext.Provider value={{theme,setTheme}}>{children}</ThemeContext.Provider>;
}
export const useTheme=()=>useContext(ThemeContext);
