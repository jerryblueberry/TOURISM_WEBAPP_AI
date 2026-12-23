"use client";
import { createContext, useContext } from 'react';

const EMPTY = { destinations: [], explore: [], company: [] };
const FooterContext = createContext(EMPTY);

/** Hands the server-loaded footer links to the footer, which many client pages render themselves. */
export function FooterProvider({ data, children }) {
  return <FooterContext.Provider value={data || EMPTY}>{children}</FooterContext.Provider>;
}

export const useFooterData = () => useContext(FooterContext);
