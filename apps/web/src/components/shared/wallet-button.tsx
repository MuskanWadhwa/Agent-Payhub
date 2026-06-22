"use client";

import { useEffect, useState } from "react";
import {
  useAccount,
  useConnect,
  useDisconnect,
  useChainId,
  useSwitchChain,
} from "wagmi";
import { avalancheFuji } from "wagmi/chains";
import { Button } from "@/components/ui/button";
import { shortAddress } from "@/lib/utils";
import { Wallet, LogOut, AlertTriangle } from "lucide-react";

/**
 * Wallet connect button. Connects an injected wallet (MetaMask/Core) and
 * prompts a network switch to Avalanche Fuji when on the wrong chain.
 *
 * Guards against SSR hydration (connectors resolve on the client) and surfaces
 * a clear message when no injected wallet is detected instead of silently
 * doing nothing.
 */
export function WalletButton() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const { address, isConnected } = useAccount();
  const { connect, connectors, isPending, error } = useConnect();
  const { disconnect } = useDisconnect();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();

  // Avoid hydration mismatch: render a stable placeholder until mounted.
  if (!mounted) {
    return (
      <Button size="sm" variant="secondary" disabled>
        <Wallet className="size-4" />
        Connect Wallet
      </Button>
    );
  }

  const hasInjected =
    typeof window !== "undefined" &&
    typeof (window as unknown as { ethereum?: unknown }).ethereum !==
      "undefined";

  if (!isConnected) {
    // Prefer a ready injected connector; fall back to the first one.
    const connector =
      connectors.find((c) => c.type === "injected") ?? connectors[0];

    if (!hasInjected) {
      return (
        <a
          href="https://metamask.io/download/"
          target="_blank"
          rel="noreferrer"
          title="No wallet detected — install MetaMask"
        >
          <Button size="sm" variant="secondary">
            <AlertTriangle className="size-4" />
            Install MetaMask
          </Button>
        </a>
      );
    }

    return (
      <div className="flex flex-col items-end gap-1">
        <Button
          size="sm"
          onClick={() => connector && connect({ connector })}
          disabled={isPending || !connector}
        >
          <Wallet className="size-4" />
          {isPending ? "Connecting…" : "Connect Wallet"}
        </Button>
        {error && (
          <span className="max-w-[220px] truncate text-xs text-destructive">
            {error.message}
          </span>
        )}
      </div>
    );
  }

  if (chainId !== avalancheFuji.id) {
    return (
      <Button
        size="sm"
        variant="secondary"
        onClick={() => switchChain({ chainId: avalancheFuji.id })}
        className="bg-warning/15 text-warning hover:bg-warning/25"
      >
        <AlertTriangle className="size-4" />
        Switch to Fuji
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="rounded-md bg-secondary px-3 py-1.5 text-xs font-mono text-secondary-foreground">
        {shortAddress(address)}
      </span>
      <Button
        size="icon"
        variant="ghost"
        onClick={() => disconnect()}
        title="Disconnect"
      >
        <LogOut className="size-4" />
      </Button>
    </div>
  );
}
