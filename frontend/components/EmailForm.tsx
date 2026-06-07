"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const schema = z.object({
  to: z.email("Nieprawidłowy adres email"),
  subject: z.string().min(1, "Temat jest wymagany"),
  body: z.string().min(10, "Treść musi mieć minimum 10 znaków"),
});

export type EmailFormData = z.infer<typeof schema>;

type Props = {
  onSubmit: (data: EmailFormData) => void;
  isPending?: boolean;
};

export default function EmailForm({ onSubmit, isPending = false }: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EmailFormData>({ resolver: zodResolver(schema) });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3 mb-10">
      <div>
        <input
          {...register("to")}
          placeholder="Do: email@example.com"
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {errors.to && <p className="text-red-400 text-xs mt-1">{errors.to.message}</p>}
      </div>

      <div>
        <input
          {...register("subject")}
          placeholder="Temat"
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {errors.subject && <p className="text-red-400 text-xs mt-1">{errors.subject.message}</p>}
      </div>

      <div>
        <textarea
          {...register("body")}
          placeholder="Treść wiadomości (min. 10 znaków)"
          rows={4}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
        />
        {errors.body && <p className="text-red-400 text-xs mt-1">{errors.body.message}</p>}
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 font-medium py-2 rounded-lg transition-colors"
      >
        {isPending ? "Wysyłanie..." : "Wyślij"}
      </button>
    </form>
  );
}
