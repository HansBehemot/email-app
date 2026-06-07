"use client";

import { useState, useRef, useEffect } from "react";
import { useSession, signIn } from "next-auth/react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { io } from "socket.io-client";
import EmailForm, { type EmailFormData } from "@/components/EmailForm";

type Filter = "all" | "pending" | "sent" | "failed";

const FILTERS: { label: string; value: Filter }[] = [
  { label: "Wszystkie", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Sent", value: "sent" },
  { label: "Failed", value: "failed" },
];

const API = `${process.env.NEXT_PUBLIC_API_URL}/emails`;

type Email = {
  id: number;
  to: string;
  subject: string;
  body: string;
  status: "pending" | "sent" | "failed";
  createdAt: string;
};

export default function Home() {
  const { data: session, status } = useSession();
  const queryClient = useQueryClient();

  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const [notifications, setNotifications] = useState<string[]>([]);
  const prevStatuses = useRef<Record<number, string>>({});
  const userId = session?.user?.email ?? "";
  const authHeaders = { "x-user-id": userId };

  const { data, isLoading } = useQuery({
    queryKey: ["emails", userId, filter, page],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: "5" });
      if (filter !== "all") params.set("status", filter);
      const res = await fetch(`${API}?${params}`, { headers: authHeaders });
      return res.json() as Promise<{ items: Email[]; total: number; page: number; totalPages: number }>;
    },
    enabled: !!session,
  });

  const emails = data?.items ?? [];
  const totalPages = data?.totalPages ?? 1;

  useEffect(() => {
    if (!session) return;
    const socket = io(process.env.NEXT_PUBLIC_API_URL!);
    socket.on("email:updated", (payload: { emailId: number; status: string; userId: string }) => {
      if (payload.userId === userId) {
        queryClient.invalidateQueries({ queryKey: ["emails", userId] });
      }
    });
    return () => { socket.disconnect(); };
  }, [session, userId, queryClient]);

  useEffect(() => {
    const newNotifs: string[] = [];
    emails.forEach((email) => {
      const prev = prevStatuses.current[email.id];
      if (prev && prev !== email.status) {
        if (email.status === "sent") newNotifs.push(`✓ Email do ${email.to} wysłany!`);
        if (email.status === "failed") newNotifs.push(`✗ Email do ${email.to} nie mógł być wysłany.`);
      }
      prevStatuses.current[email.id] = email.status;
    });
    if (newNotifs.length > 0) {
      setNotifications((n) => [...n, ...newNotifs]);
      setTimeout(() => setNotifications((n) => n.slice(newNotifs.length)), 4000);
    }
  }, [emails]);

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await fetch(`${API}/${id}`, { method: "DELETE", headers: authHeaders });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["emails", userId, filter, page] }),
  });

  const retryMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`${API}/${id}/retry`, { method: "POST", headers: authHeaders });
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["emails", userId, filter, page] }),
  });

  const sendMutation = useMutation({
    mutationFn: async (data: EmailFormData) => {
      const res = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify(data),
      });
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["emails", userId, filter, page] }),
  });

  if (status === "loading") {
    return <p className="text-center text-gray-500 mt-20">Ładowanie...</p>;
  }

  if (!session) {
    return (
      <div className="flex flex-col items-center justify-center mt-32 gap-4">
        <p className="text-gray-400">Zaloguj się żeby wysyłać emaile</p>
        <button
          onClick={() => signIn("github")}
          className="bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded-lg font-medium transition-colors"
        >
          Zaloguj przez GitHub
        </button>
      </div>
    );
  }

  return (
    <main className="max-w-2xl mx-auto py-10 px-4">
      <div className="fixed bottom-4 right-4 flex flex-col gap-2 z-50">
        {notifications.map((msg, i) => (
          <div key={i} className="bg-gray-800 border border-gray-700 text-sm px-4 py-2 rounded-lg shadow-lg">
            {msg}
          </div>
        ))}
      </div>

      <h1 className="text-2xl font-bold mb-8">Wysyłanie emaili</h1>

      <EmailForm
        onSubmit={(data) => sendMutation.mutate(data)}
        isPending={sendMutation.isPending}
      />

      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Historia emaili</h2>
        <div className="flex gap-1">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => { setFilter(f.value); setPage(1); }}
              className={`text-xs px-3 py-1 rounded-full transition-colors ${
                filter === f.value
                  ? "bg-blue-600 text-white"
                  : "bg-gray-800 text-gray-400 hover:text-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <p className="text-gray-500 text-sm">Ładowanie...</p>
      ) : emails.length === 0 ? (
        <p className="text-gray-500 text-sm">Brak emaili.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {emails.map((email) => (
            <li key={email.id} className="bg-gray-800 rounded-lg p-4">
              <div className="flex justify-between items-start mb-1">
                <span className="font-medium text-sm">{email.to}</span>
                <div className="flex items-center gap-2">
                  {email.status === "failed" && (
                    <button
                      onClick={() => retryMutation.mutate(email.id)}
                      disabled={retryMutation.isPending}
                      className="text-xs bg-gray-700 hover:bg-gray-600 disabled:opacity-50 px-2 py-0.5 rounded transition-colors"
                    >
                      Ponów
                    </button>
                  )}
                  <button
                    onClick={() => deleteMutation.mutate(email.id)}
                    disabled={deleteMutation.isPending}
                    className="text-xs text-red-400 hover:text-red-300 disabled:opacity-50 transition-colors"
                  >
                    Usuń
                  </button>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    email.status === "sent" ? "bg-green-900 text-green-300" :
                    email.status === "failed" ? "bg-red-900 text-red-300" :
                    "bg-yellow-900 text-yellow-300"
                  }`}>
                    {email.status}
                  </span>
                </div>
              </div>
              <p className="text-sm text-gray-300 font-medium">{email.subject}</p>
              <p className="text-xs text-gray-500 mt-1">{email.body}</p>
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-3 mt-6">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="text-sm px-3 py-1 bg-gray-800 rounded-lg disabled:opacity-50 hover:bg-gray-700 transition-colors"
          >
            ← Poprzednia
          </button>
          <span className="text-sm text-gray-400">{page} / {totalPages}</span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="text-sm px-3 py-1 bg-gray-800 rounded-lg disabled:opacity-50 hover:bg-gray-700 transition-colors"
          >
            Następna →
          </button>
        </div>
      )}
    </main>
  );
}
