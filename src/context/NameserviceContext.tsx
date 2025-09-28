"use client";
import {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
} from "react";

export interface DomainRecord {
  name: string;
  owner: string;
  registered_at: number;
  expires_at: number;
  default_chain: any;
  starknet_address: string;
  ethereum_address: string;
}

// StarkNet name service disabled - stub implementation
interface NameServiceContextType {
  isReady: boolean;
  isLoading: boolean;
  error: string | null;
  set_default_chain:(name: string, SupportedChain: 'Ethereum'|'Starknet') => Promise<boolean>;
  reverse_lookup:(address:string)=> Promise<string | null>;
  registerDomain: (name: string, durationYears: number) => Promise<boolean>;
  isAvailable: (name: string) => Promise<boolean>;
  resolve: (name: string) => Promise<string|null>
  getDomainInfo: (name: string) => Promise<DomainRecord | null>;
  setAddresses: (
    name: string,
    starknetAddress: string,
    ethereumAddress: string
  ) => Promise<boolean>;
  clearError: () => void;
}

const NameServiceContext = createContext<NameServiceContextType | undefined>(
  undefined
);

export function NameServiceProvider({ children }: { children: ReactNode }) {
  const [isLoading] = useState(false);
  const [error, setError] = useState<string | null>("Name service disabled (StarkNet removed)");

  // Clear error function
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Stub implementations that return false/null to indicate service is unavailable
  const registerDomain = useCallback(
    async (name: string, durationYears: number): Promise<boolean> => {
      setError("Name service disabled (StarkNet removed)");
      return false;
    },
    []
  );

  const set_default_chain = useCallback(
    async (
      name: string,
      SupportedChain: 'Ethereum'|'Starknet'
    ): Promise<boolean> => {
      setError("Name service disabled (StarkNet removed)");
      return false;
    },
    []
  );

  const setAddresses = useCallback(
    async (
      name: string,
      starknetAddress: string,
      ethereumAddress: string
    ): Promise<boolean> => {
      setError("Name service disabled (StarkNet removed)");
      return false;
    },
    []
  );

  const getDomainInfo = useCallback(
    async (name: string): Promise<DomainRecord | null> => {
      setError("Name service disabled (StarkNet removed)");
      return null;
    },
    []
  );

  const resolve = useCallback(
    async (name: string): Promise<string | null> => {
      setError("Name service disabled (StarkNet removed)");
      return null;
    },
    []
  );

  const reverse_lookup = useCallback(
    async (address: string): Promise<string | null> => {
      setError("Name service disabled (StarkNet removed)");
      return null;
    },
    []
  );

  const isAvailable = useCallback(
    async (name: string): Promise<boolean> => {
      setError("Name service disabled (StarkNet removed)");
      return false;
    },
    []
  );

  const value: NameServiceContextType = {
    isReady: false,
    isLoading,
    error,
    registerDomain,
    set_default_chain,
    isAvailable,
    resolve,
    reverse_lookup,
    getDomainInfo,
    setAddresses,
    clearError,
  };

  return (
    <NameServiceContext.Provider value={value}>
      {children}
    </NameServiceContext.Provider>
  );
}

export function useNameService() {
  const context = useContext(NameServiceContext);
  if (context === undefined) {
    throw new Error("useNameService must be used within a NameServiceProvider");
  }
  return context;
}
