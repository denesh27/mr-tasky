import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import type { BookingMessage, BookingStatus } from "../types/models";

export interface RealtimeBookingUpdate {
  booking_id: number;
  booking_code: string;
  status: BookingStatus;
  cancellation_reason?: string | null;
  updated_at?: string;
}

export interface RealtimeNotificationEvent {
  title: string;
  link_url?: string | null;
}

interface UseRealtimeEventsOptions {
  enabled: boolean;
  onBookingUpdated?: (payload: RealtimeBookingUpdate) => void;
  onBookingMessage?: (payload: BookingMessage) => void;
  onBookingCreated?: (payload: RealtimeBookingUpdate) => void;
  onNotification?: (payload: RealtimeNotificationEvent) => void;
}

export const useRealtimeEvents = ({
  enabled,
  onBookingUpdated,
  onBookingMessage,
  onBookingCreated,
  onNotification,
}: UseRealtimeEventsOptions) => {
  const [connected, setConnected] = useState(false);

  const handlersRef = useRef({
    onBookingUpdated,
    onBookingMessage,
    onBookingCreated,
    onNotification,
  });

  useEffect(() => {
    handlersRef.current = {
      onBookingUpdated,
      onBookingMessage,
      onBookingCreated,
      onNotification,
    };
  }, [onBookingUpdated, onBookingMessage, onBookingCreated, onNotification]);

  useEffect(() => {
    if (!enabled || typeof window === "undefined" || !("EventSource" in window)) {
      return;
    }

    const rawBase = api.defaults.baseURL || "";
    const base = rawBase ? rawBase.replace(/\/+$/, "") : "";
    const url = `${base}/api/realtime/stream`;
    const source = new EventSource(url, { withCredentials: true });

    const onConnected = () => setConnected(true);
    const onError = () => setConnected(false);

    const handleUpdated = (ev: MessageEvent) => {
      try {
        handlersRef.current.onBookingUpdated?.(JSON.parse(ev.data));
      } catch {
        // Ignore malformed payloads
      }
    };

    const handleMessage = (ev: MessageEvent) => {
      try {
        handlersRef.current.onBookingMessage?.(JSON.parse(ev.data));
      } catch {
        // Ignore malformed payloads
      }
    };

    const handleCreated = (ev: MessageEvent) => {
      try {
        handlersRef.current.onBookingCreated?.(JSON.parse(ev.data));
      } catch {
        // Ignore malformed payloads
      }
    };

    const handleNotification = (ev: MessageEvent) => {
      try {
        handlersRef.current.onNotification?.(JSON.parse(ev.data));
      } catch {
        // Ignore malformed payloads
      }
    };

    source.addEventListener("connected", onConnected);
    source.addEventListener("booking:updated", handleUpdated);
    source.addEventListener("booking:message", handleMessage);
    source.addEventListener("booking:created", handleCreated);
    source.addEventListener("notification:new", handleNotification);
    source.onerror = onError;

    return () => {
      source.close();
      setConnected(false);
    };
  }, [enabled]);

  return { connected };
};
